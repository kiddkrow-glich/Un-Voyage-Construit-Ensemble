import React, { useCallback, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FileImage,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { COPY, formatCurrencyDT } from "../i18n/translations";
import type {
  ContributionResult,
  Language,
  OcrErrorKind,
  OcrScanResponse,
} from "../types/journey";

interface ReceiptScannerProps {
  lang: Language;
  onConfirmAmount: (amount: number, contribution: ContributionResult | null) => void;
}

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export const ReceiptScanner: React.FC<ReceiptScannerProps> = ({
  lang,
  onConfirmAmount,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState<string>("image/png");
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  const [ocrResult, setOcrResult] = useState<OcrScanResponse | null>(null);
  const [errorKind, setErrorKind] = useState<OcrErrorKind>(null);

  const runOcrRequest = useCallback(async (dataUrl: string, mimeType: string) => {
    setIsScanning(true);
    setErrorKind(null);
    setOcrResult(null);

    try {
      const response = await fetch("/api/receipt/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType,
        }),
      });

      if (!response.ok) {
        const errData = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        if (errData.error === "UNSUPPORTED_FILE") {
          setErrorKind("unsupported_file");
        } else if (errData.error === "FILE_TOO_LARGE") {
          setErrorKind("file_too_large");
        } else {
          setErrorKind("ocr_failed");
        }
        return;
      }

      const result = (await response.json()) as OcrScanResponse;
      setOcrResult(result);

      if (result.status === "found" && result.detectedAmount !== null) {
        setErrorKind(null);
      } else if (result.status === "not_found") {
        setErrorKind("not_found");
      } else {
        setErrorKind("unreadable");
      }
    } catch {
      setErrorKind("ocr_failed");
    } finally {
      setIsScanning(false);
    }
  }, []);

  const handleFile = useCallback(
    (file: File) => {
      if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
        setPreviewUrl(null);
        setOcrResult(null);
        setErrorKind("unsupported_file");
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setPreviewUrl(null);
        setOcrResult(null);
        setErrorKind("file_too_large");
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setPreviewUrl(reader.result);
          setPreviewMime(file.type);
          void runOcrRequest(reader.result, file.type);
        }
      };
      reader.readAsDataURL(file);
    },
    [runOcrRequest]
  );

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleConfirm = (amount: number) => {
    const contribution = ocrResult?.contribution ?? null;
    setPreviewUrl(null);
    setOcrResult(null);
    onConfirmAmount(amount, contribution);
  };

  const resetScanner = () => {
    setPreviewUrl(null);
    setOcrResult(null);
    setErrorKind(null);
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white/97 border border-[#0E0868]/12 rounded-3xl shadow-xl p-6 sm:p-8">
      <div className="mb-6">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0077CC] mb-1.5">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>
            {lang === "ar"
              ? "تحقّق آلي من مساهمة «Don volontaire SOS»"
              : "Vérification optique · Don volontaire SOS"}
          </span>
        </div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0E0868]">
          {COPY.scanner.title[lang]}
        </h2>
        <p className="text-sm text-[#232323]/75 mt-1 leading-relaxed">
          {COPY.scanner.subtitle[lang]}
        </p>
      </div>

      {/* Upload / Camera Dropzone */}
      {!previewUrl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed transition-colors p-7 sm:p-9 text-center ${
            isDragging
              ? "border-[#00AEEF] bg-[#00AEEF]/8"
              : "border-[#0077CC]/28 bg-[#F8FAFC]"
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-[#00AEEF]/12 text-[#0077CC] flex items-center justify-center mx-auto mb-3.5">
            <ScanLine className="w-6 h-6" />
          </div>
          <p className="text-sm sm:text-base font-bold text-[#0E0868]">
            {COPY.scanner.dropLabel[lang]}
          </p>
          <p className="text-xs text-[#232323]/65 mt-1.5">
            {COPY.scanner.formatsHint[lang]}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full bg-[#0077CC] hover:bg-[#0062A8] text-white font-semibold text-sm px-6 py-2.5 min-h-[44px] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>{COPY.scanner.uploadBtn[lang]}</span>
            </button>

            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full border border-[#0E0868]/20 bg-white hover:bg-[#F0F9FF] text-[#0E0868] font-semibold text-sm px-6 py-2.5 min-h-[44px] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-4 h-4 text-[#0077CC]" />
              <span>{COPY.scanner.cameraBtn[lang]}</span>
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = "";
            }}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = "";
            }}
          />
        </div>
      ) : (
        /* Active Receipt Preview with Full-Height Optical Laser Sweep */
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
          <div className="sm:col-span-5 relative rounded-2xl overflow-hidden border border-[#0E0868]/15 bg-[#FAF7F0]">
            <div className="relative w-full min-h-[240px] flex items-center justify-center overflow-hidden bg-[#F3EFE6]">
              <img
                src={previewUrl}
                alt="Ticket de caisse"
                className="w-full max-h-80 object-contain mx-auto block"
              />

              {isScanning && (
                <>
                  {/* Subtle darkening veil + corner viewfinder brackets */}
                  <div
                    className="absolute inset-0 bg-[#0E0868]/10 pointer-events-none"
                    aria-hidden="true"
                  />
                  <div
                    className="absolute inset-3 pointer-events-none"
                    aria-hidden="true"
                  >
                    <span className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#00AEEF] rounded-tl-sm" />
                    <span className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#00AEEF] rounded-tr-sm" />
                    <span className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#00AEEF] rounded-bl-sm" />
                    <span className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#00AEEF] rounded-br-sm" />
                  </div>

                  {/* Full-height sweeping beam: transform translates across the full image height */}
                  <div
                    className="absolute inset-0 overflow-hidden pointer-events-none"
                    aria-hidden="true"
                  >
                    <div className="h-full w-full flex flex-col justify-end animate-optical-sweep">
                      <div className="h-16 w-full bg-gradient-to-b from-transparent via-[#00AEEF]/12 to-[#00AEEF]/30" />
                      <div className="h-[3px] w-full bg-[#00AEEF] shadow-[0_0_16px_3px_rgba(0,174,239,0.85)]" />
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={resetScanner}
              className="w-full py-2.5 text-xs font-semibold text-[#0077CC] bg-white border-t border-[#0E0868]/10 hover:bg-[#F8FAFC] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <FileImage className="w-3.5 h-3.5" />
              <span>{COPY.scanner.replaceBtn[lang]}</span>
            </button>
          </div>

          <div className="sm:col-span-7 flex flex-col justify-center space-y-4">
            {isScanning && (
              <div className="rounded-2xl bg-[#F8FAFC] border border-[#00AEEF]/35 p-5">
                <div className="flex items-center gap-3 text-[#0E0868] font-bold text-sm">
                  <RefreshCw className="w-4 h-4 text-[#00AEEF] animate-spin shrink-0" />
                  <span>{COPY.scanner.scanningStatus[lang]}</span>
                </div>
                <p className="text-xs text-[#232323]/65 mt-2 leading-relaxed">
                  {lang === "ar"
                    ? "يتم التحقق من أسطر «DON VOLONTAI» واستبعاد المجموع العام للمشتريات تلقائيًا."
                    : "Extraction ciblée des lignes « DON VOLONTAI » hors total des achats."}
                </p>
              </div>
            )}

            {/* Successful Recognition */}
            {!isScanning &&
              ocrResult?.status === "found" &&
              ocrResult.detectedAmount !== null && (
                <div className="rounded-2xl bg-[#F8FAFC] border border-[#00AEEF]/40 p-5 sm:p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#00AEEF] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-bold text-[#0077CC]">
                        {COPY.scanner.matchedLinePrefix[lang]} ·{" "}
                        {ocrResult.matchedLabel || "DON VOLONTAI"}
                        {ocrResult.donationLineCount &&
                        ocrResult.donationLineCount > 1
                          ? ` (${ocrResult.donationLineCount} ${
                              lang === "ar" ? "أسطر" : "lignes"
                            })`
                          : ""}
                      </div>
                      <div className="text-sm text-[#232323]/75 mt-1">
                        {COPY.scanner.detectedLabel[lang]}
                      </div>
                      <div className="text-3xl font-extrabold text-[#0E0868] tabular-nums mt-0.5">
                        {formatCurrencyDT(ocrResult.detectedAmount, lang)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleConfirm(ocrResult.detectedAmount!)}
                      className="rounded-full bg-[#0077CC] hover:bg-[#0062A8] text-white font-semibold text-sm px-6 py-2.5 min-h-[44px] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {COPY.scanner.confirmBtn[lang]}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void runOcrRequest(previewUrl, previewMime)
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#0E0868]/20 bg-white hover:bg-[#F8FAFC] text-[#0E0868] font-semibold text-xs px-4 py-2.5 min-h-[44px] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{COPY.scanner.retryBtn[lang]}</span>
                    </button>
                  </div>
                </div>
              )}
          </div>
        </div>
      )}

      {/* Clean Error Feedback */}
      {!isScanning && errorKind && (
        <div className="mt-5 rounded-2xl border border-[#C82A45]/30 bg-[#FFF5F7] p-4 sm:p-5 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#C82A45] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-[#0E0868]">
                {COPY.scanner.errors[errorKind].title[lang]}
              </h3>
              <p className="text-xs sm:text-sm text-[#232323]/80 mt-1 leading-relaxed">
                {COPY.scanner.errors[errorKind].desc[lang]}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {previewUrl && (
              <button
                type="button"
                onClick={() => void runOcrRequest(previewUrl, previewMime)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0077CC] hover:bg-[#0062A8] text-white font-semibold text-xs px-4 py-2 min-h-[40px] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{COPY.scanner.retryBtn[lang]}</span>
              </button>
            )}
            <button
              type="button"
              onClick={resetScanner}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#0E0868]/20 bg-white hover:bg-[#F8FAFC] text-[#0E0868] font-semibold text-xs px-4 py-2 min-h-[40px] cursor-pointer"
            >
              <FileImage className="w-3.5 h-3.5" />
              <span>{COPY.scanner.replaceBtn[lang]}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
