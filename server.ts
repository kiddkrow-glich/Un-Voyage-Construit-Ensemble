import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { createWorker } from "tesseract.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB

interface ReceiptScanBody {
  imageBase64?: unknown;
  mimeType?: unknown;
}

interface SosChatMessageInput {
  role?: unknown;
  text?: unknown;
}

interface SosChatBody {
  lang?: unknown;
  messages?: unknown;
}

interface ReceiptOcrResult {
  status: "found" | "not_found" | "unreadable";
  detectedAmount: number | null;
  donationLineCount: number;
  matchedLabel: string | null;
  confidence: "high" | "medium" | "low";
  engine?: "gemini-ai" | "tesseract-ocr";
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sanitizeAmount(val: unknown): number | null {
  if (typeof val !== "number" || !Number.isFinite(val)) return null;
  if (val <= 0 || val > 10000) return null;
  return Math.round(val * 1000) / 1000;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /503|UNAVAILABLE|429|RESOURCE_EXHAUSTED|high demand|timeout/i.test(msg);
}

async function recognizeWithGeminiAI(
  ai: GoogleGenAI,
  normalizedMime: string,
  cleanBase64: string,
  prompt: string
) {
  const attempts: Array<{
    model: string;
    thinkingLevel?: ThinkingLevel;
    delayMs: number;
  }> = [
    { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW, delayMs: 0 },
    { model: "gemini-3.1-flash-lite", delayMs: 350 },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      return await ai.models.generateContent({
        model: attempt.model,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: normalizedMime,
                data: cleanBase64,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          ...(attempt.thinkingLevel
            ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
            : {}),
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              status: {
                type: Type.STRING,
                description: 'Must be "found", "not_found", or "unreadable".',
              },
              detectedAmount: {
                type: Type.NUMBER,
                description:
                  "Total voluntary donation amount in DT summed across all donation lines, or 0 if not found.",
              },
              donationLineCount: {
                type: Type.INTEGER,
                description:
                  "Number of voluntary donation lines summed on the receipt.",
              },
              matchedLabel: {
                type: Type.STRING,
                description:
                  "Short matched donation line label only (max 36 chars), never full receipt text.",
              },
              confidence: {
                type: Type.STRING,
                description: 'Must be "high", "medium", or "low".',
              },
            },
            required: [
              "status",
              "detectedAmount",
              "donationLineCount",
              "matchedLabel",
              "confidence",
            ],
          },
        },
      });
    } catch (err) {
      lastError = err;
      if (!isTransientError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}

/**
 * Parses real OCR text lines from Tunisian supermarket receipts
 * (MG, Monoprix, Carrefour, Aziza, etc.), handling truncated thermal print
 * ("DON VOLONTAI"), thermal digit breaks ("1.(00" -> "1.000"), and summing multiple lines.
 */
function parseTunisianReceiptText(rawText: string): ReceiptOcrResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      status: "unreadable",
      detectedAmount: null,
      donationLineCount: 0,
      matchedLabel: null,
      confidence: "low",
      engine: "tesseract-ocr",
    };
  }

  const excludedLineRegex =
    /\b(total|sous[\s-]*total|net\s*a\s*payer|especes|espèces|carte|rendu|timbre|sac\s*de\s*caiss|ticket\s*no|caissier|caisse)\b/i;
  const donationLineRegex =
    /(don\s*volont|volontai|volontaire|don\s*sos|donation\s*sos|donsos)/i;

  let totalDonation = 0;
  let lineCount = 0;
  let firstLabel: string | null = null;

  for (const line of lines) {
    if (excludedLineRegex.test(line)) continue;
    if (!donationLineRegex.test(line)) continue;

    // Normalize common thermal printer OCR breaks inside decimal numbers on this line
    // e.g. "1.(00" -> "1.000", "1.C00" -> "1.000", "1,O00" -> "1.000"
    const normalizedNumbersLine = line.replace(
      /(\d+)[.,]([0-9OoCc(\[]+)/g,
      (_match, intPart: string, fracPart: string) => {
        const cleanedFrac = fracPart
          .replace(/[OoCc(\[]/g, "0")
          .replace(/[^0-9]/g, "");
        return `${intPart}.${cleanedFrac}`;
      }
    );

    const amountMatches = normalizedNumbersLine.match(/\b\d+\.\d{1,3}\b/g);
    let lineAmount: number | null = null;

    if (amountMatches && amountMatches.length > 0) {
      const candidate = Number(amountMatches[amountMatches.length - 1]);
      if (Number.isFinite(candidate) && candidate > 0 && candidate <= 500) {
        lineAmount = Math.round(candidate * 1000) / 1000;
      }
    } else {
      // Fallback: look for standalone integer DT like "DON SOS 2 DT"
      const intMatch = line.match(/\b(\d{1,3})\s*(?:dt|tnd)\b/i);
      if (intMatch) {
        const val = Number(intMatch[1]);
        if (Number.isFinite(val) && val > 0 && val <= 500) {
          lineAmount = val;
        }
      }
    }

    if (lineAmount !== null) {
      totalDonation += lineAmount;
      lineCount += 1;
      if (!firstLabel) {
        const labelMatch = line.match(
          /(don\s*volont\w*|volontai\w*|don\s*sos)/i
        );
        firstLabel = labelMatch ? labelMatch[1].toUpperCase() : "DON VOLONTAI";
      }
    }
  }

  if (lineCount > 0 && totalDonation > 0) {
    return {
      status: "found",
      detectedAmount: Math.round(totalDonation * 1000) / 1000,
      donationLineCount: lineCount,
      matchedLabel: firstLabel,
      confidence: "medium",
      engine: "tesseract-ocr",
    };
  }

  const looksLikeReceipt = lines.some((l) =>
    /(total|caisse|ticket|merci|mg\b|monoprix|carrefour|aziza|dt\b|\d+[.,]\d{2,3})/i.test(
      l
    )
  );

  return {
    status: looksLikeReceipt ? "not_found" : "unreadable",
    detectedAmount: null,
    donationLineCount: 0,
    matchedLabel: null,
    confidence: looksLikeReceipt ? "high" : "low",
    engine: "tesseract-ocr",
  };
}

let tesseractWorkerPromise: Promise<
  Awaited<ReturnType<typeof createWorker>>
> | null = null;

function getTesseractWorker() {
  if (!tesseractWorkerPromise) {
    tesseractWorkerPromise = createWorker("fra+eng");
  }
  return tesseractWorkerPromise;
}

async function recognizeWithTesseract(
  cleanBase64: string
): Promise<ReceiptOcrResult> {
  const imageBuffer = Buffer.from(cleanBase64, "base64");
  const worker = await getTesseractWorker();
  const result = await worker.recognize(imageBuffer);
  return parseTunisianReceiptText(result.data.text || "");
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: "12mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/receipt/scan", async (req: Request, res: Response) => {
    const body = req.body as ReceiptScanBody;

    if (
      typeof body?.mimeType !== "string" ||
      !ALLOWED_MIME_TYPES.has(body.mimeType.toLowerCase())
    ) {
      res.status(400).json({
        error: "UNSUPPORTED_FILE",
        message: "Supported formats: JPG, PNG, WEBP.",
      });
      return;
    }

    if (typeof body?.imageBase64 !== "string" || body.imageBase64.length < 32) {
      res.status(400).json({
        error: "INVALID_IMAGE",
        message: "Missing or invalid image payload.",
      });
      return;
    }

    const cleanBase64 = body.imageBase64.replace(
      /^data:image\/[a-zA-Z0-9+.-]+;base64,/,
      ""
    );
    const approxBytes = Math.floor((cleanBase64.length * 3) / 4);
    if (approxBytes > MAX_IMAGE_BYTES) {
      res.status(400).json({
        error: "FILE_TOO_LARGE",
        message: "Image exceeds the 8 MB limit.",
      });
      return;
    }

    const normalizedMime =
      body.mimeType.toLowerCase() === "image/jpg"
        ? "image/jpeg"
        : body.mimeType.toLowerCase();

    const prompt = [
      "You are an AI receipt recognition specialist for Tunisian supermarket checkout receipts (MG / Magasin Général, Monoprix, Carrefour, Aziza, Géant).",
      "Examine the uploaded receipt image and identify ALL voluntary SOS donation lines.",
      "",
      "WHAT THE DONATION LINE LOOKS LIKE ON REAL TUNISIAN RECEIPTS:",
      '- Often truncated by thermal printers as "DON VOLONTAI" (e.g. "1 DON VOLONTAI  1.000  1.000")',
      '- Or written as "DON VOLONTAIRE", "DON VOLONTAIRE SOS", "DON SOS", "DONATION SOS", or Arabic "تبرع طوعي"',
      "- CRITICAL: When a shopper donates 2 DT or 3 DT, cashiers often scan the 1 DT item multiple times on separate lines, e.g.:",
      "    1 DON VOLONTAI  1.000  1.000",
      "    1 DON VOLONTAI  1.000  1.000",
      "    1 DON VOLONTAI  1.000  1.000",
      "  In that case, there are 3 donation lines totaling 3.000 DT (donationLineCount = 3, detectedAmount = 3.0).",
      "- Or if a single line has quantity > 1 (e.g. '3 DON VOLONTAI 1.000 3.000'), use the line total (3.0).",
      "",
      "WHAT TO STRICTLY IGNORE:",
      "- NEVER use the overall purchase TOTAL, SOUS-TOTAL, NET A PAYER, ESPECES, CARTE, or RENDU.",
      "- NEVER confuse 'TIMBRE' / 'TIMBRE 100 M' (fiscal stamp 0.100 DT) or 'SAC DE CAISS' with the donation.",
      "- NEVER include grocery items (juice, chips, milk, bread, etc.).",
      "- Handle Tunisian decimal formats with comma or dot (1,000 = 1.0, 2.500 = 2.5).",
      "",
      "OUTPUT RULES:",
      '- status must be one of: "found", "not_found", "unreadable".',
      '- If one or more voluntary donation lines are found, set status = "found", detectedAmount = sum of all voluntary donation lines in DT, donationLineCount = number of donation lines summed, and matchedLabel = short label found (e.g. "DON VOLONTAI" or "Don volontaire SOS", max 36 chars, NO personal/store/card info).',
      '- If the image is readable as a receipt but has NO voluntary donation line, set status = "not_found", detectedAmount = 0, donationLineCount = 0, matchedLabel = "".',
      '- If the image is too blurry, dark, cropped, or not a receipt, set status = "unreadable", detectedAmount = 0, donationLineCount = 0, matchedLabel = "".',
    ].join("\n");

    const ai = getGeminiClient();
    if (ai) {
      try {
        const response = await recognizeWithGeminiAI(
          ai,
          normalizedMime,
          cleanBase64,
          prompt
        );

        const rawText = (response.text ?? "{}").trim();
        const parsed = JSON.parse(rawText) as Partial<ReceiptOcrResult>;

        const validStatuses = new Set(["found", "not_found", "unreadable"]);
        const status =
          typeof parsed.status === "string" && validStatuses.has(parsed.status)
            ? (parsed.status as ReceiptOcrResult["status"])
            : "unreadable";

        const detectedAmount =
          status === "found" ? sanitizeAmount(parsed.detectedAmount) : null;

        const safeStatus: ReceiptOcrResult["status"] =
          status === "found" && detectedAmount === null ? "not_found" : status;

        const donationLineCount =
          safeStatus === "found" &&
          typeof parsed.donationLineCount === "number" &&
          parsed.donationLineCount >= 1
            ? Math.min(50, Math.round(parsed.donationLineCount))
            : safeStatus === "found"
              ? 1
              : 0;

        const matchedLabel =
          typeof parsed.matchedLabel === "string"
            ? parsed.matchedLabel.slice(0, 40).trim() || null
            : null;

        const confidence =
          parsed.confidence === "high" ||
          parsed.confidence === "medium" ||
          parsed.confidence === "low"
            ? parsed.confidence
            : "medium";

        res.json({
          status: safeStatus,
          detectedAmount,
          donationLineCount,
          matchedLabel,
          confidence,
          engine: "gemini-ai",
        });
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn("[OCR Gemini transient fallback to Tesseract]:", msg);
      }
    }

    // Real pixel-level OCR fallback via Tesseract.js when Gemini AI experiences 503 high demand
    try {
      const tessResult = await recognizeWithTesseract(cleanBase64);
      res.json(tessResult);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[OCR Tesseract error]:", msg);
      res.status(502).json({
        error: "OCR_PROCESSING_ERROR",
        message: "Unable to process receipt image right now.",
      });
    }
  });

  app.post("/api/sos-chat", async (req: Request, res: Response) => {
    const body = req.body as SosChatBody;
    const lang = body?.lang === "ar" ? "ar" : body?.lang === "fr" ? "fr" : null;

    if (!lang) {
      res.status(400).json({
        error: "INVALID_LANGUAGE",
        message: "Language must be 'fr' or 'ar'.",
      });
      return;
    }

    if (
      !Array.isArray(body?.messages) ||
      body.messages.length === 0 ||
      body.messages.length > 12
    ) {
      res.status(400).json({
        error: "INVALID_MESSAGES",
        message: "Conversation must contain between 1 and 12 messages.",
      });
      return;
    }

    const sanitizedTurns: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];
    for (const rawMsg of body.messages as SosChatMessageInput[]) {
      const role =
        rawMsg?.role === "user"
          ? "user"
          : rawMsg?.role === "assistant"
            ? "model"
            : null;
      const text = typeof rawMsg?.text === "string" ? rawMsg.text.trim() : "";
      if (!role || text.length === 0 || text.length > 600) {
        res.status(400).json({
          error: "INVALID_MESSAGE_ITEM",
          message: "Each message must include a valid role and non-empty text (max 600 chars).",
        });
        return;
      }
      sanitizedTurns.push({ role, parts: [{ text }] });
    }

    if (sanitizedTurns[sanitizedTurns.length - 1].role !== "user") {
      res.status(400).json({
        error: "INVALID_CONVERSATION_ORDER",
        message: "The latest message must come from the user.",
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "CHAT_UNAVAILABLE",
        message: "Assistant service is not configured on this server.",
      });
      return;
    }

    const systemInstruction = [
      lang === "ar"
        ? "أنت المساعد التعريفي لحملة «تبرع طوعي SOS / عملية 1 دينار» في النموذج التضامني لقرى الأطفال SOS تونس. أجب دائمًا باللغة العربية الواضحة والدافئة والمحترمة في جملتين إلى أربع جمل مركزة."
        : "Tu es l'assistant d'information de l'opération « Don volontaire SOS / 1 Dinar » pour le prototype solidaire dédié à SOS Villages d'Enfants Tunisie. Réponds toujours en français chaleureux, clair et bienveillant en 2 à 4 phrases concises.",
      "",
      "VERIFIED FACTS (sosve.tn — ONLY rely on these verified facts and never invent statistics or personal stories):",
      "- Organization: Association Tunisienne des Villages d'Enfants SOS (ATVSOS), founded in Tunisia in 1981 to protect and raise children without parental care or in vulnerable family situations inside stable family-style homes with SOS mothers.",
      "- Four SOS Villages in Tunisia: Gammarth (northern suburbs of Tunis, first village opened in the 1980s), Akouda (near Sousse in the Sahel), Siliana (North-West Tunisia, including educational/kindergarten programs), and Mahrès (Sfax governorate).",
      "- Opération « Don volontaire SOS » / 1 Dinar: Authorized officially with partner Tunisian supermarkets (such as Magasin Général / MG, Carrefour, Monoprix, Géant). At checkout, shoppers can voluntarily add 1 DT or more, printed transparently on the receipt as « DON VOLONTAI » / « Don volontaire SOS ».",
      "- Purpose: All collected checkout donations go toward SOS Villages d'Enfants Tunisie to fight school dropout and provide school supplies (notebooks, pens), textbooks/reading support, and safe school transport.",
      "- Important boundaries: This website is an informational thank-you prototype built for the Code for a Cause hackathon (SOS SUP'COM), NOT the official SOS website. It never processes payments, never collects donations online, and never stores receipt images or banking info.",
      "- Official channels: For official online donations, child sponsorship, or fiscal receipts for supermarket donations, direct users to the official site https://www.sosve.tn or SOS donor support (+216 58 371 002).",
    ].join("\n");

    const chatModels: Array<{
      model: string;
      thinkingLevel?: ThinkingLevel;
      delayMs: number;
    }> = [
      { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW, delayMs: 0 },
      { model: "gemini-3.1-flash-lite", delayMs: 350 },
    ];

    let lastError: unknown;
    for (const attempt of chatModels) {
      if (attempt.delayMs > 0) {
        await sleep(attempt.delayMs);
      }
      try {
        const response = await ai.models.generateContent({
          model: attempt.model,
          contents: sanitizedTurns,
          config: {
            systemInstruction,
            ...(attempt.thinkingLevel
              ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
              : {}),
          },
        });

        const reply = (response.text ?? "").trim();
        if (!reply) {
          res.status(502).json({
            error: "EMPTY_CHAT_RESPONSE",
            message: "Unable to generate a response right now.",
          });
          return;
        }

        res.json({ reply });
        return;
      } catch (err) {
        lastError = err;
        if (!isTransientError(err)) {
          break;
        }
      }
    }

    const errMsg = lastError instanceof Error ? lastError.message : String(lastError);
    console.error("[SOS Chat error]:", errMsg);
    const isQuota = /429|RESOURCE_EXHAUSTED/i.test(errMsg);
    const isAuth = /403|PERMISSION_DENIED|API_KEY_INVALID|ACCESS_TOKEN_SCOPE_INSUFFICIENT/i.test(errMsg);
    const isUnavailable = /503|UNAVAILABLE|high demand|timeout/i.test(errMsg);
    const statusCode = isAuth ? 403 : isQuota ? 429 : isUnavailable ? 503 : 502;
    const errorCode = isAuth
      ? "CHAT_API_KEY_INVALID"
      : isQuota
        ? "CHAT_QUOTA_EXCEEDED"
        : isUnavailable
          ? "CHAT_UPSTREAM_BUSY"
          : "CHAT_UPSTREAM_ERROR";
    res.status(statusCode).json({
      error: errorCode,
      message: isAuth
        ? "Gemini API key permission or configuration issue. Check Settings > Secrets."
        : isQuota
          ? "Gemini API quota exceeded right now."
          : "Unable to reach the SOS assistant right now.",
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
