import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { createWorker } from "tesseract.js";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { receiptFingerprint, type ReceiptParts } from "./receiptIdentity.ts";
import { mkdirSync } from "fs";
import { createClient } from "@libsql/client";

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
// Dev server only when asked for: `npm start` must never serve source files.
const IS_DEV = process.argv.includes("--dev");
const CAMPAIGN_GOAL_DT = Number(process.env.CAMPAIGN_GOAL_DT) || 1000;
// The checkout donation is a 1 DT line, sometimes scanned a few times; more is a misread or a forgery.
const MAX_COUNTED_DT = 10;

// Hosted Turso database when TURSO_DATABASE_URL is set (survives restarts and redeploys);
// otherwise a local SQLite file for development.
const DATA_DIR = process.env.DATA_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "data");
if (!process.env.TURSO_DATABASE_URL) mkdirSync(DATA_DIR, { recursive: true });
const db = createClient(
  process.env.TURSO_DATABASE_URL
    ? { url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN }
    : { url: `file:${path.join(DATA_DIR, "campaign.db")}` }
);
await db.execute(`CREATE TABLE IF NOT EXISTS receipts (
  fingerprint TEXT PRIMARY KEY,
  amount REAL NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
)`);

async function campaignSnapshot() {
  const { rows } = await db.execute(
    "SELECT COALESCE(SUM(amount), 0) AS totalDt, COUNT(*) AS receipts FROM receipts"
  );
  const totalDt = Math.round(Number(rows[0].totalDt) * 1000) / 1000;
  return {
    totalDt,
    receipts: Number(rows[0].receipts),
    goalDt: CAMPAIGN_GOAL_DT,
    percent: Math.min(100, (totalDt / CAMPAIGN_GOAL_DT) * 100),
  };
}

/** Records a verified donation once per receipt; returns whether it was newly counted. */
async function recordContribution(fingerprint: string | null, amount: number | null) {
  if (!fingerprint || amount === null) return { counted: false, reason: "no_receipt_id" as const };
  const result = await db.execute({
    sql: "INSERT OR IGNORE INTO receipts (fingerprint, amount) VALUES (?, ?)",
    args: [fingerprint, Math.min(amount, MAX_COUNTED_DT)],
  });
  return result.rowsAffected > 0
    ? { counted: true, reason: null }
    : { counted: false, reason: "duplicate" as const };
}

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
  receiptParts?: ReceiptParts | null;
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
              purchaseDate: {
                type: Type.STRING,
                description:
                  "Purchase date as printed, DD/MM/YYYY. Empty string if not legible or if the receipt is marked SPECIMEN / DEMONSTRATION.",
              },
              purchaseTime: {
                type: Type.STRING,
                description: "Purchase time as printed, HH:MM. Empty string if not legible.",
              },
              ticketNumber: {
                type: Type.STRING,
                description:
                  "Ticket / transaction number as printed. Empty string if not legible or if the receipt is marked SPECIMEN / DEMONSTRATION.",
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
    const date = rawText.match(/\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/)?.[0];
    const time = rawText.match(/\b\d{1,2}:\d{2}(?::\d{2})?\b/)?.[0];
    const ticket = rawText.match(/(?:ticket|n[°o])\D{0,12}([\d-]{3,})/i)?.[1];
    return {
      status: "found",
      detectedAmount: Math.round(totalDonation * 1000) / 1000,
      donationLineCount: lineCount,
      matchedLabel: firstLabel,
      confidence: "medium",
      engine: "tesseract-ocr",
      // Specimen receipts (the app's own samples) are never an identity worth counting.
      receiptParts: /specimen/i.test(rawText) ? null : { date, time, ticket },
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
  app.set("trust proxy", 1); // behind Cloud Run / one reverse proxy: rate limits key on the real client IP

  app.use(
    helmet({
      contentSecurityPolicy: IS_DEV
        ? false // Vite's dev client injects inline scripts
        : {
            directives: {
              "script-src": ["'self'"],
              "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
              "font-src": ["'self'", "https://fonts.gstatic.com"],
              "img-src": ["'self'", "data:", "blob:"],
            },
          },
    })
  );
  app.use(express.json({ limit: "12mb" }));

  const scanLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "RATE_LIMITED", message: "Too many scans, please retry in a few minutes." },
  });
  const chatLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "RATE_LIMITED", message: "Too many messages, please retry in a few minutes." },
  });

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get("/api/campaign", async (_req: Request, res: Response) => {
    try {
      res.json(await campaignSnapshot());
    } catch (err) {
      console.error("[Campaign DB error]:", err instanceof Error ? err.message : err);
      res.status(503).json({ error: "CAMPAIGN_UNAVAILABLE" });
    }
  });

  app.post("/api/receipt/scan", scanLimiter, async (req: Request, res: Response) => {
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

    // 1) Read the receipt (Gemini, else Tesseract). 2) Count it once, outside both reads,
    // so a database error can never trigger a second read and a second count.
    let ocr: (Omit<ReceiptOcrResult, "receiptParts"> & { fingerprint: string | null }) | null = null;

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

        const str = (v: unknown) => (typeof v === "string" ? v : null);
        const raw = parsed as Record<string, unknown>;
        const fingerprint =
          safeStatus === "found"
            ? receiptFingerprint({
                date: str(raw.purchaseDate),
                time: str(raw.purchaseTime),
                ticket: str(raw.ticketNumber),
              })
            : null;
        ocr = {
          status: safeStatus,
          detectedAmount,
          donationLineCount,
          matchedLabel,
          confidence,
          engine: "gemini-ai",
          fingerprint,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn("[OCR Gemini transient fallback to Tesseract]:", msg);
      }
    }

    // Real pixel-level OCR fallback via Tesseract.js when Gemini is missing or unavailable
    if (!ocr) {
      try {
        const { receiptParts, ...tessResult } = await recognizeWithTesseract(cleanBase64);
        ocr = { ...tessResult, fingerprint: receiptFingerprint(receiptParts ?? null) };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("[OCR Tesseract error]:", msg);
        res.status(502).json({
          error: "OCR_PROCESSING_ERROR",
          message: "Unable to process receipt image right now.",
        });
        return;
      }
    }

    const { fingerprint, ...result } = ocr;
    try {
      // Record before reading the total so this receipt is included in it.
      const contribution =
        result.status === "found" ? await recordContribution(fingerprint, result.detectedAmount) : null;
      res.json({ ...result, contribution, campaign: await campaignSnapshot() });
    } catch (err) {
      console.error("[Campaign DB error]:", err instanceof Error ? err.message : err);
      res.status(503).json({
        error: "CAMPAIGN_UNAVAILABLE",
        message: "Unable to record the receipt right now, please retry.",
      });
    }
  });

  app.post("/api/sos-chat", chatLimiter, async (req: Request, res: Response) => {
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
        ? "The SOS assistant is not available right now."
        : isQuota
          ? "Gemini API quota exceeded right now."
          : "Unable to reach the SOS assistant right now.",
    });
  });

  if (IS_DEV) {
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
