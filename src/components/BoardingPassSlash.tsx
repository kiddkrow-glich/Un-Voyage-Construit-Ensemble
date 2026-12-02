import React, { useMemo, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, Scissors, TrainFront } from "lucide-react";
import { COPY, formatCurrencyDT } from "../i18n/translations";
import type { Language } from "../types/journey";
import { SosLogo } from "./SosLogo";

interface BoardingPassSlashProps {
  lang: Language;
  amount: number;
  onStartJourney: () => void;
}

/**
 * Deterministic Code-128 inspired barcode bar widths derived from the contribution value
 * so each ticket renders sharp, authentic transit vector bars.
 */
function buildBarcodeBars(seedValue: number): Array<{ x: number; w: number }> {
  const bars: Array<{ x: number; w: number }> = [];
  let cursor = 0;
  const patternSeed = Math.max(101, Math.round(seedValue * 1000) + 2026);

  for (let i = 0; i < 34; i++) {
    const hash = Math.abs(Math.sin((i + 1) * 19.37 + patternSeed * 0.13));
    const barW = i < 2 || i > 31 ? 2.5 : hash > 0.65 ? 3.2 : hash > 0.3 ? 1.8 : 1.0;
    const gap = hash > 0.5 ? 2.2 : 1.3;
    bars.push({ x: cursor, w: barW });
    cursor += barW + gap;
  }
  return bars;
}

export const BoardingPassSlash: React.FC<BoardingPassSlashProps> = ({
  lang,
  amount,
  onStartJourney,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [slashProgress, setSlashProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isSlashed, setIsSlashed] = useState(false);

  const serialRef = useMemo(() => {
    const millimes = String(Math.round(amount * 1000)).padStart(4, "0");
    return `SOS-TN-${millimes}-2026`;
  }, [amount]);

  const barcodeBars = useMemo(() => buildBarcodeBars(amount), [amount]);
  const totalBarcodeWidth =
    barcodeBars.length > 0
      ? barcodeBars[barcodeBars.length - 1].x +
        barcodeBars[barcodeBars.length - 1].w
      : 120;

  const completeSlash = () => {
    if (isSlashed) return;
    setSlashProgress(1);
    setIsSlashed(true);
    window.setTimeout(() => {
      onStartJourney();
    }, 680);
  };

  const updateSlashFromPointer = (clientX: number) => {
    const track = trackRef.current;
    if (!track || isSlashed) return;
    const rect = track.getBoundingClientRect();
    const raw = (clientX - rect.left) / rect.width;
    const progress = lang === "ar" ? 1 - raw : raw;
    const clamped = Math.max(0, Math.min(1, progress));
    setSlashProgress(clamped);
    if (clamped >= 0.72) {
      completeSlash();
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div className="relative drop-shadow-[0_20px_40px_rgba(14,8,104,0.16)]">
        {/* Main Transit Boarding Pass Body */}
        <div
          className={`paper-ticket-surface relative rounded-t-3xl border border-b-0 border-[#D9D0BE] overflow-hidden transition-transform duration-500 ease-out ${
            isSlashed ? "-translate-y-2.5" : ""
          }`}
        >
          {/* Top Security Color Band (Official SOS Cyan -> Navy) */}
          <div className="h-2.5 w-full bg-gradient-to-r from-[#0E0868] via-[#0077CC] to-[#00AEEF]" />

          {/* Header Strip */}
          <div className="px-6 sm:px-9 pt-5 pb-4 border-b border-[#0E0868]/10 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-[11px] font-bold tracking-[0.14em] text-[#0077CC] uppercase">
                {COPY.boarding.kicker[lang]} · {serialRef}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0E0868]">
                {COPY.boarding.title[lang]}
              </h2>
            </div>
            <SosLogo lang={lang} />
          </div>

          {/* Ticket Body: Split Manifest + Authentic Barcode Stub */}
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left / Center Route & Contribution Manifest */}
            <div className="md:col-span-8 p-6 sm:px-9 sm:py-6 space-y-5">
              {/* Origin -> Destination Transit Graphic */}
              <div className="flex items-center justify-between gap-3 py-2 border-b border-[#0E0868]/10">
                <div>
                  <div className="text-[11px] font-bold tracking-wider text-[#232323]/55">
                    {COPY.boarding.departureLabel[lang]}
                  </div>
                  <div className="text-base sm:text-lg font-extrabold text-[#0E0868] mt-0.5">
                    {COPY.boarding.departureValue[lang]}
                  </div>
                </div>

                <div className="flex-1 flex items-center justify-center px-2">
                  <div className="w-2 h-2 rounded-full bg-[#0E0868]" />
                  <div className="flex-1 h-px border-t-2 border-dotted border-[#0077CC]/60 mx-2 relative flex items-center justify-center">
                    <TrainFront className="w-4 h-4 text-[#0077CC] bg-[#FAF7F0] px-0.5" />
                  </div>
                  <div className="w-2.5 h-2.5 rounded-full bg-[#00AEEF]" />
                </div>

                <div className="text-end">
                  <div className="text-[11px] font-bold tracking-wider text-[#232323]/55">
                    {COPY.boarding.destinationLabel[lang]}
                  </div>
                  <div className="text-base sm:text-lg font-extrabold text-[#0077CC] mt-0.5">
                    {COPY.boarding.destinationValue[lang]}
                  </div>
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <div className="text-[11px] font-bold tracking-wider text-[#232323]/55">
                    {COPY.boarding.contributionLabel[lang]}
                  </div>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#0E0868] tabular-nums mt-0.5">
                    {formatCurrencyDT(amount, lang)}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold tracking-wider text-[#232323]/55">
                    {COPY.boarding.carrierLabel[lang]}
                  </div>
                  <div className="text-sm font-bold text-[#0E0868] mt-1">
                    {COPY.boarding.carrierValue[lang]}
                  </div>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <div className="text-[11px] font-bold tracking-wider text-[#232323]/55">
                    {COPY.boarding.receiptRefLabel[lang]}
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0077CC] mt-1">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{COPY.boarding.receiptRefValue[lang]}</span>
                  </div>
                </div>
              </div>

              {/* Thank-you Line + Circular Validation Ink Stamp */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm sm:text-base font-bold text-[#0E0868]">
                    {COPY.boarding.mainThank[lang]}
                  </p>
                  <p className="text-xs text-[#232323]/75 mt-0.5 leading-relaxed">
                    {COPY.boarding.subThank[lang]}
                  </p>
                </div>

                {/* Ink Stamp Seal */}
                <div
                  className="shrink-0 self-start sm:self-center border-2 border-[#C82A45]/60 text-[#C82A45] rounded-full w-20 h-20 flex flex-col items-center justify-center text-center bg-white/40 select-none animate-stamp-press"
                  aria-hidden="true"
                >
                  <span className="text-[9px] font-extrabold tracking-widest uppercase">
                    SOS TUNISIE
                  </span>
                  <span className="text-[11px] font-extrabold leading-tight mt-0.5 tabular-nums">
                    {formatCurrencyDT(amount, lang)}
                  </span>
                  <span className="text-[8px] font-bold uppercase opacity-80 mt-0.5">
                    {lang === "ar" ? "مثبّت" : "VALIDÉ"}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Security Barcode & Elevation Panel */}
            <div className="md:col-span-4 border-t md:border-t-0 md:border-s border-dashed border-[#0E0868]/18 bg-[#F4EFE4]/65 p-5 sm:p-6 flex flex-col items-center justify-between gap-4">
              <div className="w-full flex items-center justify-between text-[10px] font-bold tracking-widest text-[#0E0868]/60 uppercase">
                <span>{lang === "ar" ? "الرمز المرجعي" : "CODE CONTRÔLE"}</span>
                <span className="tabular-nums">V·2026</span>
              </div>

              {/* Crisp Code-128 Style SVG Barcode */}
              <div className="w-full bg-white rounded-xl border border-[#0E0868]/12 p-3 flex flex-col items-center">
                <svg
                  viewBox={`0 0 ${totalBarcodeWidth} 52`}
                  className="w-full h-14 max-w-[180px]"
                  aria-hidden="true"
                >
                  {barcodeBars.map((bar, idx) => (
                    <rect
                      key={idx}
                      x={bar.x}
                      y={0}
                      width={bar.w}
                      height={52}
                      fill="#0E0868"
                    />
                  ))}
                </svg>
                <div className="font-mono text-[10px] tracking-[0.18em] text-[#0E0868]/80 mt-1.5 tabular-nums">
                  {serialRef}
                </div>
              </div>

              {/* Miniature Elevation Contour */}
              <svg
                viewBox="0 0 160 32"
                className="w-full max-w-[150px] h-7"
                aria-hidden="true"
              >
                <path
                  d="M6 26 C 48 26, 68 12, 108 14 C 128 15, 140 8, 152 6"
                  fill="none"
                  stroke="#00AEEF"
                  strokeWidth="2.5"
                  strokeDasharray="4 3"
                  strokeLinecap="round"
                />
                <circle cx="6" cy="26" r="3" fill="#0E0868" />
                <polygon points="145,12 152,4 159,12" fill="#0077CC" />
              </svg>
            </div>
          </div>
        </div>

        {/* Interactive Perforated Tear / Slash Seam with Die-Cut Side Notches */}
        <div
          ref={trackRef}
          onPointerDown={(e) => {
            setIsDragging(true);
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            updateSlashFromPointer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (isDragging) updateSlashFromPointer(e.clientX);
          }}
          onPointerUp={() => {
            setIsDragging(false);
            if (!isSlashed && slashProgress < 0.72) {
              setSlashProgress(0);
            }
          }}
          className="relative bg-[#FAF7F0] border-x border-[#D9D0BE] py-4 px-7 cursor-ew-resize select-none touch-none"
          role="slider"
          aria-label={COPY.boarding.slashInstruction[lang]}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(slashProgress * 100)}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              completeSlash();
            }
          }}
        >
          {/* Die-Cut Semicircular Ticket Notches */}
          <div
            className="absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#DCECF7] border border-[#D9D0BE] shadow-inner"
            aria-hidden="true"
          />
          <div
            className="absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#DCECF7] border border-[#D9D0BE] shadow-inner"
            aria-hidden="true"
          />

          {/* Perforation Dots */}
          <div
            className="h-0.5 w-full border-t-2 border-dashed border-[#0E0868]/30"
            aria-hidden="true"
          />

          {/* Active Cut Line */}
          <div
            className="absolute top-1/2 -translate-y-1/2 h-1 bg-[#00AEEF] rounded-full transition-[width] duration-75"
            style={{
              width: `${slashProgress * 90}%`,
              left: lang === "ar" ? "auto" : "5%",
              right: lang === "ar" ? "5%" : "auto",
            }}
          />

          {/* Draggable Scissors Handle */}
          <div
            className={`absolute top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0077CC] text-white shadow-lg ring-4 ring-white flex items-center justify-center transition-transform hover:scale-105 ${
              slashProgress === 0 && !isDragging && !isSlashed
                ? "animate-scissors-nudge"
                : ""
            }`}
            style={{
              left:
                lang === "ar"
                  ? `calc(${(1 - slashProgress) * 85}% + 5%)`
                  : `calc(${slashProgress * 85}% + 5%)`,
            }}
          >
            <Scissors className="w-4 h-4" />
          </div>
        </div>

        {/* Detachable Perforated Bottom Stub (physically tears away downward/tilted) */}
        <div
          className={`paper-ticket-surface rounded-b-3xl border border-t-0 border-[#D9D0BE] px-6 sm:px-9 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 transition-all duration-500 ease-out origin-top-left ${
            isSlashed
              ? "opacity-0 translate-y-14 rotate-[-3.5deg] scale-95 pointer-events-none"
              : "opacity-100"
          }`}
        >
          <div className="text-xs sm:text-sm text-[#0E0868]/80 font-medium">
            {COPY.boarding.slashInstruction[lang]}
          </div>

          <button
            type="button"
            onClick={completeSlash}
            className="inline-flex items-center gap-2 rounded-full bg-[#0077CC] hover:bg-[#0062A8] text-white font-semibold text-sm px-6 py-2.5 min-h-[44px] shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{COPY.boarding.slashCta[lang]}</span>
            <ArrowRight
              className={`w-4 h-4 ${lang === "ar" ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>

      <p className="text-center text-xs text-[#232323]/70 mt-4">
        {COPY.boarding.metaphorNote[lang]}
      </p>
    </div>
  );
};
