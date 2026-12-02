import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, Scissors, TrainFront } from "lucide-react";
import { COPY, formatCurrencyDT } from "../i18n/translations";
import type { Language } from "../types/journey";
import { SosLogo } from "./SosLogo";

interface BoardingPassSlashProps {
  lang: Language;
  amount: number;
  onStartJourney: () => void;
}

const PAPER_SPECKS = [
  { left: "16%", tx: "-14px", ty: "26px", rot: "-115deg", delay: "0ms", color: "#FAF7F0" },
  { left: "28%", tx: "12px", ty: "38px", rot: "145deg", delay: "40ms", color: "#00AEEF" },
  { left: "41%", tx: "-18px", ty: "32px", rot: "-165deg", delay: "75ms", color: "#D9D0BE" },
  { left: "53%", tx: "16px", ty: "42px", rot: "120deg", delay: "110ms", color: "#FAF7F0" },
  { left: "66%", tx: "-10px", ty: "35px", rot: "-95deg", delay: "140ms", color: "#00AEEF" },
  { left: "78%", tx: "20px", ty: "30px", rot: "160deg", delay: "175ms", color: "#FAF7F0" },
  { left: "88%", tx: "24px", ty: "44px", rot: "190deg", delay: "210ms", color: "#D9D0BE" },
] as const;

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
  const rafRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const [slashProgress, setSlashProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isAutoCutting, setIsAutoCutting] = useState(false);
  const [isSlashed, setIsSlashed] = useState(false);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, []);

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

  const triggerTearRelease = () => {
    setSlashProgress(1);
    setIsAutoCutting(false);
    setIsSlashed(true);
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    timeoutRef.current = window.setTimeout(
      () => {
        onStartJourney();
      },
      prefersReduced ? 120 : 760
    );
  };

  const completeSlash = (startFrom = slashProgress) => {
    if (isSlashed || isAutoCutting) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced || startFrom >= 0.96) {
      triggerTearRelease();
      return;
    }

    setIsAutoCutting(true);
    setIsDragging(false);
    const origin = Math.max(0, Math.min(0.95, startFrom));
    const duration = Math.round(420 * (1 - origin) + 120);
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-in-out scissor glide
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const nextProgress = origin + (1 - origin) * eased;
      setSlashProgress(nextProgress);

      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        triggerTearRelease();
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  };

  const updateSlashFromPointer = (clientX: number) => {
    const track = trackRef.current;
    if (!track || isSlashed || isAutoCutting) return;
    const rect = track.getBoundingClientRect();
    const raw = (clientX - rect.left) / rect.width;
    const progress = lang === "ar" ? 1 - raw : raw;
    const clamped = Math.max(0, Math.min(1, progress));
    setSlashProgress(clamped);
    if (clamped >= 0.72) {
      completeSlash(clamped);
    }
  };

  const isActivelyCutting = isDragging || isAutoCutting;
  // Subtle physical tension droop on the stub as the cut progresses before tearing free
  const preTearTiltDeg = isSlashed
    ? 0
    : slashProgress * (lang === "ar" ? -2.2 : 2.2);
  const preTearDropPx = isSlashed ? 0 : slashProgress * 5;

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div className="relative drop-shadow-[0_20px_40px_rgba(14,8,104,0.16)]">
        {/* Main Transit Boarding Pass Body + Serrated Bottom Edge */}
        <div
          className={`relative transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isSlashed
              ? "-translate-y-4 rotate-[0.5deg] drop-shadow-[0_20px_36px_rgba(14,8,104,0.18)]"
              : ""
          }`}
        >
          <div className="paper-ticket-surface relative rounded-t-3xl border border-b-0 border-[#D9D0BE] overflow-hidden">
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

          {/* Serrated Lower Teeth Revealed Against 3D Scene Once Cut Begins */}
          <div
            className={`pointer-events-none absolute -bottom-2.5 inset-x-0 h-2.5 ticket-serration-bottom transition-opacity duration-150 ${
              isSlashed || slashProgress > 0.08 ? "opacity-100" : "opacity-0"
            }`}
            aria-hidden="true"
          />
        </div>

        {/* Interactive Perforated Tear / Slash Seam with Die-Cut Side Notches & Progressive Split */}
        <div
          ref={trackRef}
          onPointerDown={(e) => {
            if (isSlashed || isAutoCutting) return;
            setIsDragging(true);
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            updateSlashFromPointer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (isDragging) updateSlashFromPointer(e.clientX);
          }}
          onPointerUp={() => {
            setIsDragging(false);
            if (!isSlashed && !isAutoCutting && slashProgress < 0.72) {
              setSlashProgress(0);
            }
          }}
          onPointerCancel={() => {
            setIsDragging(false);
            if (!isSlashed && !isAutoCutting) setSlashProgress(0);
          }}
          className={`relative border-x transition-colors duration-200 py-4 px-7 cursor-ew-resize select-none touch-none ${
            isSlashed
              ? "bg-transparent border-transparent"
              : "bg-[#FAF7F0] border-[#D9D0BE]"
          }`}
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
            className={`absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#DCECF7] border border-[#D9D0BE] shadow-inner transition-opacity duration-200 ${
              isSlashed ? "opacity-0" : "opacity-100"
            }`}
            aria-hidden="true"
          />
          <div
            className={`absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#DCECF7] border border-[#D9D0BE] shadow-inner transition-opacity duration-200 ${
              isSlashed ? "opacity-0" : "opacity-100"
            }`}
            aria-hidden="true"
          />

          {/* Uncut Perforation Line */}
          {!isSlashed && (
            <div
              className="h-0.5 w-full border-t-2 border-dashed border-[#0E0868]/30"
              aria-hidden="true"
            />
          )}

          {/* Progressive Split Seam Opening Behind the Scissors */}
          {!isSlashed && slashProgress > 0 && (
            <div
              className="absolute top-1/2 -translate-y-1/2 h-2.5 rounded-full bg-gradient-to-b from-[#0E0868]/25 via-[#00AEEF]/45 to-transparent shadow-[0_0_10px_rgba(0,174,239,0.5)] pointer-events-none"
              style={{
                width: `${slashProgress * 88}%`,
                left: lang === "ar" ? "auto" : "6%",
                right: lang === "ar" ? "6%" : "auto",
              }}
              aria-hidden="true"
            />
          )}

          {/* Active Luminous Cut Line */}
          {!isSlashed && (
            <div
              className="absolute top-1/2 -translate-y-1/2 h-[3px] bg-[#00AEEF] rounded-full shadow-[0_0_10px_rgba(0,174,239,0.8)] pointer-events-none"
              style={{
                width: `${slashProgress * 88}%`,
                left: lang === "ar" ? "auto" : "6%",
                right: lang === "ar" ? "6%" : "auto",
              }}
              aria-hidden="true"
            />
          )}

          {/* Torn Paper Fiber Specks Released Along the Tear */}
          {isSlashed &&
            PAPER_SPECKS.map((speck, idx) => (
              <span
                key={idx}
                className="pointer-events-none absolute top-1/2 w-2.5 h-2 rounded-xs border border-[#0E0868]/15 animate-paper-speck"
                style={
                  {
                    left: speck.left,
                    backgroundColor: speck.color,
                    animationDelay: speck.delay,
                    "--tx": speck.tx,
                    "--ty": speck.ty,
                    "--rot": speck.rot,
                  } as React.CSSProperties
                }
                aria-hidden="true"
              />
            ))}

          {/* Draggable / Animated Snipping Scissors Handle */}
          <div
            className={`absolute top-1/2 w-10 h-10 rounded-full bg-[#0077CC] text-white shadow-lg ring-4 ring-white flex items-center justify-center transition-opacity duration-200 ${
              isSlashed
                ? "opacity-0 scale-125 pointer-events-none"
                : isActivelyCutting
                  ? "animate-scissor-snip"
                  : "animate-scissors-nudge hover:scale-105"
            }`}
            style={{
              left:
                lang === "ar"
                  ? `calc(${(1 - slashProgress) * 84}% + 5%)`
                  : `calc(${slashProgress * 84}% + 5%)`,
            }}
          >
            <Scissors
              className={`w-4 h-4 ${lang === "ar" ? "-scale-x-100" : ""}`}
            />
          </div>
        </div>

        {/* Detachable Perforated Bottom Stub with Serrated Top Teeth & Hinge Physics */}
        <div
          className={`relative transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            lang === "ar" ? "origin-top-left" : "origin-top-right"
          } ${
            isSlashed
              ? lang === "ar"
                ? "opacity-0 translate-y-20 translate-x-4 rotate-[8.5deg] scale-[0.96] pointer-events-none"
                : "opacity-0 translate-y-20 -translate-x-4 rotate-[-8.5deg] scale-[0.96] pointer-events-none"
              : "opacity-100"
          }`}
          style={
            !isSlashed && slashProgress > 0
              ? {
                  transform: `translateY(${preTearDropPx.toFixed(1)}px) rotate(${preTearTiltDeg.toFixed(2)}deg)`,
                }
              : undefined
          }
        >
          {/* Top Serrated Paper Edge Exposed During Tear */}
          <div
            className={`pointer-events-none absolute -top-2.5 inset-x-0 h-2.5 ticket-serration-stub-top transition-opacity duration-150 ${
              isSlashed || slashProgress > 0.08 ? "opacity-100" : "opacity-0"
            }`}
            aria-hidden="true"
          />

          <div className="paper-ticket-surface rounded-b-3xl border border-t-0 border-[#D9D0BE] px-6 sm:px-9 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs sm:text-sm text-[#0E0868]/80 font-medium">
              {COPY.boarding.slashInstruction[lang]}
            </div>

            <button
              type="button"
              onClick={() => completeSlash()}
              disabled={isAutoCutting || isSlashed}
              className="inline-flex items-center gap-2 rounded-full bg-[#0077CC] hover:bg-[#0062A8] disabled:opacity-75 text-white font-semibold text-sm px-6 py-2.5 min-h-[44px] shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{COPY.boarding.slashCta[lang]}</span>
              <ArrowRight
                className={`w-4 h-4 ${lang === "ar" ? "rotate-180" : ""}`}
              />
            </button>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-[#232323]/70 mt-4">
        {COPY.boarding.metaphorNote[lang]}
      </p>
    </div>
  );
};
