import React, { useState } from "react";
import { Check, Download, Heart, RotateCcw, Share2 } from "lucide-react";
import {
  COPY,
  formatCurrencyDT,
  getPersonalizedThankYouTier,
} from "../i18n/translations";
import type { Language } from "../types/journey";
import { SosLogo } from "./SosLogo";

interface FinalDestinationProps {
  lang: Language;
  amount: number;
  onRestart: () => void;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Corner Zellige architectural filigree SVG that scales ornamental detail across Tiers 1-4
 */
const ZelligeCornerFiligree: React.FC<{
  level: 1 | 2 | 3 | 4;
  color: string;
  secondaryColor: string;
  position: "tl" | "tr" | "bl" | "br";
}> = ({ level, color, secondaryColor, position }) => {
  const rotateMap = {
    tl: "rotate(0deg)",
    tr: "rotate(90deg)",
    br: "rotate(180deg)",
    bl: "rotate(270deg)",
  };
  const posClassMap = {
    tl: "top-3 left-3",
    tr: "top-3 right-3",
    bl: "bottom-3 left-3",
    br: "bottom-3 right-3",
  };

  return (
    <svg
      viewBox="0 0 64 64"
      className={`w-12 h-12 sm:w-14 sm:h-14 absolute ${posClassMap[position]} pointer-events-none`}
      style={{ transform: rotateMap[position] }}
      aria-hidden="true"
    >
      <path
        d="M4 52 L4 4 L52 4"
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="square"
      />
      <path
        d="M11 40 L11 11 L40 11"
        fill="none"
        stroke={secondaryColor}
        strokeWidth="1.4"
        opacity="0.7"
      />
      {/* Zellige geometric corner star petal */}
      <polygon
        points="11,11 24,11 18,18 11,24"
        fill={color}
        opacity={level >= 3 ? "0.9" : "0.65"}
      />
      {level >= 2 && (
        <polygon
          points="26,11 33,7 33,15"
          fill={secondaryColor}
          opacity="0.85"
        />
      )}
      {level >= 3 && (
        <>
          <polygon
            points="11,26 7,33 15,33"
            fill={secondaryColor}
            opacity="0.85"
          />
          <circle cx="23" cy="23" r="3" fill={color} />
        </>
      )}
      {level === 4 && (
        <circle
          cx="18"
          cy="18"
          r="9"
          fill="none"
          stroke={color}
          strokeWidth="1.2"
          strokeDasharray="2 2"
        />
      )}
    </svg>
  );
};

export const FinalDestination: React.FC<FinalDestinationProps> = ({
  lang,
  amount,
  onRestart,
}) => {
  const [copied, setCopied] = useState(false);
  const [renderingCard, setRenderingCard] = useState(false);
  const tier = getPersonalizedThankYouTier(amount, lang);
  const formattedAmt = formatCurrencyDT(amount, lang);
  const level = tier.level;
  const serialCode = `SOS-${String(Math.round(amount * 1000)).padStart(4, "0")}-2026`;

  const theme = {
    1: {
      outerBorder: "border-[#0077CC]/35",
      innerBorder: "border-[#00AEEF]/35",
      crownBg: "bg-gradient-to-b from-[#EDF7FD] to-[#FAF7F0]",
      filigreeMain: "#0077CC",
      filigreeSub: "#00AEEF",
      isRoyalCrown: false,
    },
    2: {
      outerBorder: "border-[#0077CC]/55",
      innerBorder: "border-[#00AEEF]/45",
      crownBg: "bg-gradient-to-b from-[#DDF1FC] via-[#EFF9FE] to-[#FAF7F0]",
      filigreeMain: "#0E0868",
      filigreeSub: "#00AEEF",
      isRoyalCrown: false,
    },
    3: {
      outerBorder: "border-[#C9962B]/70",
      innerBorder: "border-[#C9962B]/40",
      crownBg: "bg-gradient-to-b from-[#FDF2D6] via-[#FAF6EA] to-[#FAF7F0]",
      filigreeMain: "#B6831C",
      filigreeSub: "#0077CC",
      isRoyalCrown: false,
    },
    4: {
      outerBorder: "border-[#D4A03E]",
      innerBorder: "border-[#D4A03E]/55",
      crownBg: "bg-gradient-to-b from-[#0E0868] via-[#141E72] to-[#1A3B8E]",
      filigreeMain: "#D4A03E",
      filigreeSub: "#00AEEF",
      isRoyalCrown: true,
    },
  }[level];

  const handleShare = async () => {
    const shareText = `${COPY.hero.tagline[lang]} — ${COPY.destination.headline[lang]} (${formattedAmt}) · ${tier.editionName} · SOS Villages d'Enfants Tunisie`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: COPY.brand.name[lang],
          text: shareText,
        });
        return;
      }
    } catch {
      // Fallback to clipboard copy
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      // Ignore clipboard permissions errors
    }
  };

  /**
   * Generates a 1400x940 museum-grade institutional certificate PNG
   * matching the selected edition's crest, filigree, wreath, and bilingual typography.
   */
  const handleDownloadCard = async () => {
    setRenderingCard(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1400;
      canvas.height = 940;
      const ctx = canvas.getContext("2d")!;

      // 1. Archival Paper Backdrop
      ctx.fillStyle = "#FAF7F0";
      ctx.fillRect(0, 0, 1400, 940);

      // Crown area gradient
      const crownGrad = ctx.createLinearGradient(0, 0, 0, 320);
      if (level === 4) {
        crownGrad.addColorStop(0, "#0E0868");
        crownGrad.addColorStop(1, "#183687");
        ctx.fillStyle = crownGrad;
        ctx.fillRect(40, 40, 1320, 265);
      } else if (level === 3) {
        crownGrad.addColorStop(0, "#FCEEC9");
        crownGrad.addColorStop(1, "#FAF7F0");
        ctx.fillStyle = crownGrad;
        ctx.fillRect(40, 40, 1320, 280);
      } else if (level === 2) {
        crownGrad.addColorStop(0, "#DBF0FC");
        crownGrad.addColorStop(1, "#FAF7F0");
        ctx.fillStyle = crownGrad;
        ctx.fillRect(40, 40, 1320, 270);
      } else {
        crownGrad.addColorStop(0, "#ECF7FE");
        crownGrad.addColorStop(1, "#FAF7F0");
        ctx.fillStyle = crownGrad;
        ctx.fillRect(40, 40, 1320, 260);
      }

      // 2. Radiant Golden Sunbeams for Tiers 3 & 4
      if (level >= 3) {
        ctx.save();
        ctx.translate(700, 405);
        const rays = level === 4 ? 28 : 16;
        for (let r = 0; r < rays; r++) {
          ctx.rotate((Math.PI * 2) / rays);
          ctx.fillStyle =
            level === 4
              ? "rgba(212, 160, 62, 0.065)"
              : "rgba(201, 150, 43, 0.075)";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-22, -480);
          ctx.lineTo(22, -480);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. Double Hairline Institutional Frame + Zellige Corner Filigree
      const frameMain = level >= 3 ? "#C9962B" : "#0E0868";
      const frameSub = level === 4 ? "#D4A03E" : "#00AEEF";

      ctx.strokeStyle = frameMain;
      ctx.lineWidth = level >= 3 ? 4.5 : 3.5;
      ctx.strokeRect(38, 38, 1324, 864);

      ctx.strokeStyle = frameSub;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(54, 54, 1292, 832);

      // Zellige diamond frieze band at top of certificate (Tiers 2+)
      if (level >= 2) {
        const friezeColors =
          level === 4
            ? ["#D4A03E", "#00AEEF", "#F5C451", "#C82A45"]
            : level === 3
              ? ["#C9962B", "#0077CC", "#00AEEF"]
              : ["#00AEEF", "#0077CC", "#0E0868"];
        const steps = 32;
        for (let i = 0; i < steps; i++) {
          const fx = 100 + (i * 1200) / (steps - 1);
          const fy = level === 4 ? 305 : 54;
          ctx.fillStyle = friezeColors[i % friezeColors.length];
          ctx.beginPath();
          ctx.moveTo(fx, fy - 7);
          ctx.lineTo(fx + 7, fy);
          ctx.lineTo(fx, fy + 7);
          ctx.lineTo(fx - 7, fy);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Four Corner Gold/Cobalt Zellige Ornate Brackets
      const corners: Array<[number, number, number, number]> = [
        [54, 54, 1, 1],
        [1346, 54, -1, 1],
        [54, 886, 1, -1],
        [1346, 886, -1, -1],
      ];
      for (const [cx, cy, sx, sy] of corners) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(sx, sy);
        ctx.fillStyle = frameMain;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(38, 0);
        ctx.lineTo(24, 14);
        ctx.lineTo(14, 24);
        ctx.lineTo(0, 38);
        ctx.closePath();
        ctx.fill();
        if (level >= 3) {
          ctx.fillStyle = frameSub;
          ctx.beginPath();
          ctx.arc(30, 30, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Official SOS Logo
      const logoImg = await loadImage(
        level === 4
          ? lang === "ar"
            ? "/assets/brand/sos_logo_ar.png"
            : "/assets/brand/sos_icon_white.png"
          : lang === "ar"
            ? "/assets/brand/sos_icon.png"
            : "/assets/brand/sos_logo_fr.png"
      );
      if (logoImg) {
        const targetH = 66;
        const targetW = (logoImg.width / logoImg.height) * targetH;
        ctx.drawImage(logoImg, 700 - targetW / 2, 74, targetW, targetH);
      }

      ctx.direction = lang === "ar" ? "rtl" : "ltr";
      ctx.textAlign = "center";

      // 5. Institutional Classification & Headline
      ctx.fillStyle = level === 4 ? "#F5C451" : "#0077CC";
      ctx.font = "bold 18px Cairo, sans-serif";
      ctx.fillText(
        `${COPY.destination.certificateHeader[lang]} · ${tier.editionName}`,
        700,
        178
      );

      ctx.fillStyle = level === 4 ? "#FFFFFF" : "#0E0868";
      ctx.font = "bold 46px Cairo, sans-serif";
      ctx.fillText(COPY.destination.headline[lang], 700, 238);

      ctx.fillStyle = level === 4 ? "#BFE9FF" : "#0077CC";
      ctx.font = "600 22px Cairo, sans-serif";
      ctx.fillText(COPY.hero.tagline[lang], 700, 278);

      // 6. Central Medallion & Botanical Laurel Arcs
      const medY = 415;
      if (level >= 2) {
        ctx.strokeStyle = level >= 3 ? "#C9962B" : "#00AEEF";
        ctx.lineWidth = level >= 3 ? 3 : 2;
        ctx.beginPath();
        ctx.arc(700, medY, 200, Math.PI * 0.78, Math.PI * 1.22);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(700, medY, 200, -Math.PI * 0.22, Math.PI * 0.22);
        ctx.stroke();
      }

      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = level >= 3 ? "#C9962B" : "#0E0868";
      ctx.lineWidth = level >= 3 ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.roundRect(510, medY - 46, 380, 92, 46);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#0E0868";
      ctx.font = "bold 46px Cairo, sans-serif";
      ctx.fillText(formattedAmt, 700, medY + 15);

      // 7. Gratitude Title & Multi-Line Message
      ctx.fillStyle = level >= 3 ? "#9E6E14" : "#0077CC";
      ctx.font = "bold 26px Cairo, sans-serif";
      ctx.fillText(tier.title, 700, 520);

      ctx.fillStyle = "#232323";
      ctx.font = "23px Cairo, sans-serif";
      const words = tier.message.split(" ");
      const lines: string[] = [];
      let current = "";
      for (const w of words) {
        const test = current ? `${current} ${w}` : w;
        if (ctx.measureText(test).width > 980) {
          lines.push(current);
          current = w;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);
      lines.slice(0, 3).forEach((line, i) => {
        ctx.fillText(line, 700, 570 + i * 38);
      });

      // 8. Official Signature & Embossed Wax Stamp
      ctx.strokeStyle = "rgba(14, 8, 104, 0.14)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(140, 725);
      ctx.lineTo(1260, 725);
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.direction = "ltr";
      ctx.fillStyle = "#0E0868";
      ctx.font = "bold 18px Cairo, sans-serif";
      ctx.fillText("SOS Villages d'Enfants Tunisie · sosve.tn", 140, 772);
      ctx.fillStyle = "#475569";
      ctx.font = "15px monospace";
      ctx.fillText(
        `REF: ${serialCode} · Prototype Code for a Cause (non officiel)`,
        140,
        802
      );

      // Circular Heart Rose Stamp on Right
      ctx.save();
      ctx.translate(1160, 788);
      ctx.strokeStyle = "#C82A45";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#C82A45";
      ctx.font = "bold 13px Cairo, sans-serif";
      ctx.fillText("MERCI", 0, -4);
      ctx.font = "bold 11px Cairo, sans-serif";
      ctx.fillText("OPÉRATION 1 DT", 0, 14);
      ctx.restore();

      const link = document.createElement("a");
      link.download = `certificat-sos-tunisie-${serialCode}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setRenderingCard(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div
        className={`paper-ticket-surface rounded-3xl border-2 ${theme.outerBorder} shadow-[0_26px_60px_rgba(14,8,104,0.16)] overflow-hidden relative`}
      >
        {/* Inner Archival Hairline & Corner Zellige Filigree */}
        <div
          className={`m-2.5 sm:m-3.5 rounded-[20px] border ${theme.innerBorder} overflow-hidden relative bg-[#FAF7F0]/40`}
        >
          <ZelligeCornerFiligree
            level={level}
            color={theme.filigreeMain}
            secondaryColor={theme.filigreeSub}
            position="tl"
          />
          <ZelligeCornerFiligree
            level={level}
            color={theme.filigreeMain}
            secondaryColor={theme.filigreeSub}
            position="tr"
          />
          <ZelligeCornerFiligree
            level={level}
            color={theme.filigreeMain}
            secondaryColor={theme.filigreeSub}
            position="bl"
          />
          <ZelligeCornerFiligree
            level={level}
            color={theme.filigreeMain}
            secondaryColor={theme.filigreeSub}
            position="br"
          />

          {/* Crown Header (Evolves into Gold Sunbeams in Tier 3 and Sovereign Navy in Tier 4) */}
          <div
            className={`relative ${theme.crownBg} px-6 sm:px-14 pt-9 pb-7 border-b ${
              theme.isRoyalCrown ? "border-[#D4A03E]/60" : "border-[#0E0868]/10"
            } text-center overflow-hidden`}
          >
            {/* Delicate gold/cyan foil sheen sweep for Tiers 2-4 */}
            {level >= 2 && (
              <div
                className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-foil-sheen"
                aria-hidden="true"
              />
            )}
            {/* Radiant sunbeams for Tiers 3 & 4 */}
            {level >= 3 && (
              <svg
                viewBox="0 0 800 300"
                className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
                aria-hidden="true"
              >
                {Array.from({ length: level === 4 ? 18 : 12 }).map((_, i) => (
                  <polygon
                    key={i}
                    points="400,260 375,-60 425,-60"
                    fill={level === 4 ? "#F5C451" : "#C9962B"}
                    transform={`rotate(${i * (360 / (level === 4 ? 18 : 12))} 400 260)`}
                  />
                ))}
              </svg>
            )}

            <div className="relative z-10 flex flex-col items-center space-y-3">
              <SosLogo
                lang={lang}
                variant={theme.isRoyalCrown ? "light" : "default"}
              />

              {/* Quiet Institutional Metadata (Zero-Pill Unboxed Format) */}
              <div
                className={`text-[11px] sm:text-xs font-bold tracking-[0.15em] uppercase ${
                  theme.isRoyalCrown
                    ? "text-[#F5C451]"
                    : level >= 3
                      ? "text-[#9E6E14]"
                      : "text-[#0077CC]"
                }`}
              >
                {COPY.destination.certificateHeader[lang]} · {tier.editionName}
              </div>

              <h2
                className={`text-2xl sm:text-4xl font-extrabold leading-tight ${
                  theme.isRoyalCrown ? "text-white" : "text-[#0E0868]"
                }`}
              >
                {COPY.destination.headline[lang]}
              </h2>

              <p
                className={`text-sm font-semibold ${
                  theme.isRoyalCrown ? "text-[#BFE9FF]" : "text-[#0077CC]"
                }`}
              >
                {COPY.hero.tagline[lang]}
              </p>
            </div>
          </div>

          {/* Certificate Zellige Diamond Frieze Divider (Tiers 2+) */}
          {level >= 2 && (
            <div
              className="h-2.5 w-full flex items-center justify-center gap-2 bg-[#F3ECE0] border-b border-[#0E0868]/10 overflow-hidden px-4"
              aria-hidden="true"
            >
              {Array.from({ length: 28 }).map((_, i) => {
                const palette =
                  level === 4
                    ? ["#D4A03E", "#00AEEF", "#F5C451", "#C82A45"]
                    : level === 3
                      ? ["#C9962B", "#0077CC", "#00AEEF"]
                      : ["#00AEEF", "#0077CC", "#0E0868"];
                return (
                  <span
                    key={i}
                    className="w-2 h-2 rotate-45 shrink-0"
                    style={{ backgroundColor: palette[i % palette.length] }}
                  />
                );
              })}
            </div>
          )}

          {/* Main Gratitude & Contribution Medallion */}
          <div className="px-6 sm:px-14 py-8 sm:py-10 flex flex-col items-center text-center space-y-6">
            {/* Contribution Medallion flanked by subtle laurel arcs */}
            <div className="relative flex items-center justify-center">
              <div
                className={`rounded-full bg-white px-8 sm:px-12 py-5 border-2 shadow-sm ${
                  level >= 3
                    ? "border-[#D4A03E] shadow-[0_8px_24px_rgba(201,150,43,0.14)]"
                    : "border-[#00AEEF]/60"
                }`}
              >
                <div className="text-[11px] font-bold tracking-wider text-[#232323]/60 uppercase">
                  {COPY.destination.verifiedAmountLabel[lang]}
                </div>
                <div className="text-3xl sm:text-5xl font-extrabold text-[#0E0868] tabular-nums mt-0.5">
                  {formattedAmt}
                </div>
                <div
                  className={`text-xs font-bold mt-1 ${
                    level >= 3 ? "text-[#9E6E14]" : "text-[#0077CC]"
                  }`}
                >
                  {tier.sealTitle}
                </div>
              </div>
            </div>

            {/* Deeply Appreciative Tier Title & Editorial Body Prose */}
            <div className="max-w-2xl space-y-3">
              <h3 className="text-lg sm:text-xl font-extrabold text-[#0E0868]">
                {tier.title}
              </h3>
              <p className="text-sm sm:text-base text-[#232323]/85 leading-relaxed">
                {tier.message}
              </p>
              <p className="text-sm font-bold text-[#0077CC] pt-1">
                « {tier.emphasis} »
              </p>
            </div>

            {/* Institutional Signature & Embossed Wax Stamp Row */}
            <div className="w-full max-w-2xl pt-6 border-t border-[#0E0868]/12 flex flex-col sm:flex-row items-center justify-between gap-5 text-start">
              <div className="space-y-1 text-center sm:text-start">
                <div className="text-xs font-extrabold text-[#0E0868]">
                  {COPY.brand.name[lang]}
                </div>
                <div className="text-[11px] text-[#232323]/65 font-mono tabular-nums">
                  {COPY.brand.campaignTag[lang]} · {serialCode}
                </div>
              </div>

              {/* Circular Heart-Rose Official Recognition Stamp */}
              <div className="inline-flex items-center gap-3 rounded-full border-2 border-[#C82A45]/55 bg-white/90 px-4 py-2 text-[#C82A45] shadow-sm animate-stamp-press">
                <Heart className="w-4 h-4 fill-[#C82A45]/20 shrink-0" />
                <span className="text-xs font-extrabold tracking-wider uppercase whitespace-nowrap">
                  {COPY.destination.stamp[lang]}
                </span>
              </div>
            </div>

            {/* Clean Action Toolbar */}
            <div className="w-full max-w-2xl pt-4 border-t border-[#0E0868]/10 space-y-3">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleDownloadCard()}
                  disabled={renderingCard}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0077CC] hover:bg-[#0062A8] text-white font-semibold text-sm px-6 py-3 min-h-[44px] shadow-sm transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>{COPY.destination.downloadCardBtn[lang]}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-2 rounded-full border border-[#0077CC]/35 bg-white hover:bg-[#F0F9FF] text-[#0E0868] font-semibold text-sm px-5 py-3 min-h-[44px] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-[#00AEEF]" />
                      <span>{COPY.destination.copiedMsg[lang]}</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4 text-[#0077CC]" />
                      <span>{COPY.destination.shareBtn[lang]}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#232323]/75 hover:text-[#0E0868] px-3 py-2 min-h-[40px] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{COPY.destination.restartBtn[lang]}</span>
                </button>
              </div>

              <p className="text-[11px] text-[#232323]/65 text-center">
                {COPY.destination.privacyCardNote[lang]}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
