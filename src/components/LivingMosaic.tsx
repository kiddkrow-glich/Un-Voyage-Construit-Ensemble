import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Bus,
  CheckCircle2,
  Lock,
  PencilRuler,
  RotateCw,
  School,
} from "lucide-react";
import {
  CAMPAIGN_PROGRESS,
  COPY,
  formatCurrencyDT,
} from "../i18n/translations";
import type { Language, MosaicRegionId } from "../types/journey";

interface LivingMosaicProps {
  lang: Language;
  confirmedAmount: number | null;
  onContinueToDestination: () => void;
}

interface ZelligeTile {
  id: string;
  points: string;
  mutedFill: string;
  vividFill: string;
  region: MosaicRegionId;
  orderScore: number;
  kind: "star" | "petal" | "diamond";
}

const TILES_PER_DT = 5;

function zoneForColumn(col: number): MosaicRegionId {
  if (col <= 2) return "supplies";
  if (col <= 5) return "books";
  if (col <= 7) return "bus";
  return "school";
}

function paletteForZone(
  region: MosaicRegionId,
  kind: "star" | "petal" | "diamond",
  variantIdx: number
): string {
  if (kind === "star") {
    switch (region) {
      case "supplies":
        return variantIdx % 2 === 0 ? "#00AEEF" : "#C82A45";
      case "books":
        return variantIdx % 2 === 0 ? "#0E0868" : "#0077CC";
      case "bus":
        return variantIdx % 2 === 0 ? "#E0A82E" : "#2F856B";
      case "school":
        return variantIdx % 2 === 0 ? "#D4A03E" : "#C82A45";
    }
  }

  if (kind === "diamond") {
    switch (region) {
      case "supplies":
        return variantIdx % 2 === 0 ? "#0E0868" : "#0077CC";
      case "books":
        return variantIdx % 2 === 0 ? "#00AEEF" : "#D4A03E";
      case "bus":
        return variantIdx % 2 === 0 ? "#0E0868" : "#00AEEF";
      case "school":
        return variantIdx % 2 === 0 ? "#0E0868" : "#F5C451";
    }
  }

  const petalPalettes: Record<MosaicRegionId, string[]> = {
    supplies: ["#0077CC", "#5AC8F5", "#FAF7F0", "#2F856B"],
    books: ["#0077CC", "#0E0868", "#8AD8FA", "#FAF7F0"],
    bus: ["#2F856B", "#F0B93A", "#0077CC", "#FAF7F0"],
    school: ["#0E0868", "#D4A03E", "#00AEEF", "#FAF7F0"],
  };
  const pal = petalPalettes[region];
  return pal[variantIdx % pal.length];
}

/**
 * Generates an exact, edge-to-edge interlocking Tunisian Zellige geometric mural
 * (10 columns x 4 rows on a 1200x480 viewBox, square 120x120 rosette cells).
 */
function buildZelligeMural(): ZelligeTile[] {
  const cols = 10;
  const rows = 4;
  const cellSize = 120;
  const half = cellSize / 2;
  const f = 24.85;
  const innerScale = 0.49;

  const tiles: ZelligeTile[] = [];
  const fmtPts = (pts: Array<[number, number]>) =>
    pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = c * cellSize + half;
      const cy = r * cellSize + half;
      const region = zoneForColumn(c);

      const outer: Array<[number, number]> = [
        [cx - f, cy - half],
        [cx + f, cy - half],
        [cx + half, cy - f],
        [cx + half, cy + f],
        [cx + f, cy + half],
        [cx - f, cy + half],
        [cx - half, cy + f],
        [cx - half, cy - f],
      ];

      const starPts: Array<[number, number]> = [];
      const innerOct: Array<[number, number]> = [];
      for (let i = 0; i < 8; i++) {
        innerOct.push([
          cx + (outer[i][0] - cx) * innerScale,
          cy + (outer[i][1] - cy) * innerScale,
        ]);
      }

      for (let i = 0; i < 8; i++) {
        const next = (i + 1) % 8;
        const mx = (innerOct[i][0] + innerOct[next][0]) / 2;
        const my = (innerOct[i][1] + innerOct[next][1]) / 2;
        starPts.push([
          cx + (innerOct[i][0] - cx) * 0.72,
          cy + (innerOct[i][1] - cy) * 0.72,
        ]);
        starPts.push([
          cx + (mx - cx) * 1.24,
          cy + (my - cy) * 1.24,
        ]);
      }

      const baseOrder = c * 10 + (r === 1 || r === 2 ? 0 : 1.5);

      for (let i = 0; i < 8; i++) {
        const next = (i + 1) % 8;
        const mutedTones = ["#EAE3D5", "#E2DAC9", "#F0EAE0", "#DCD3C1"];
        tiles.push({
          id: `petal-${r}-${c}-${i}`,
          points: fmtPts([outer[i], outer[next], innerOct[next], innerOct[i]]),
          mutedFill: mutedTones[(r + c + i) % mutedTones.length],
          vividFill: paletteForZone(
            region,
            "petal",
            (i % 2 === 0 ? 0 : 1) + ((c + r) % 2 === 0 ? 0 : 2)
          ),
          region,
          orderScore: baseOrder + i * 0.35,
          kind: "petal",
        });
      }

      tiles.push({
        id: `star-${r}-${c}`,
        points: fmtPts(starPts),
        mutedFill: "#D5CCB9",
        vividFill: paletteForZone(region, "star", c + r),
        region,
        orderScore: baseOrder + 3.2,
        kind: "star",
      });
    }
  }

  const dHalf = half - f;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const vx = c * cellSize;
      const vy = r * cellSize;
      const region = zoneForColumn(Math.min(cols - 1, Math.max(0, c - 1)));
      tiles.push({
        id: `diamond-${r}-${c}`,
        points: fmtPts([
          [vx, vy - dHalf],
          [vx + dHalf, vy],
          [vx, vy + dHalf],
          [vx - dHalf, vy],
        ]),
        mutedFill: "#DFD7C6",
        vividFill: paletteForZone(region, "diamond", c + r),
        region,
        orderScore: Math.max(0, c - 0.5) * 10 + 1.8 + r * 0.25,
        kind: "diamond",
      });
    }
  }

  tiles.sort((a, b) => a.orderScore - b.orderScore);
  return tiles;
}

/**
 * Generates an octagonal Zellige medallion frame path centered at (0, 0)
 */
function buildOctagonPoints(radius: number): string {
  const cut = radius * 0.4142;
  const pts: Array<[number, number]> = [
    [-cut, -radius],
    [cut, -radius],
    [radius, -cut],
    [radius, cut],
    [cut, radius],
    [-cut, radius],
    [-radius, cut],
    [-radius, -cut],
  ];
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

export const LivingMosaic: React.FC<LivingMosaicProps> = ({
  lang,
  confirmedAmount,
  onContinueToDestination,
}) => {
  const allTiles = useMemo(() => buildZelligeMural(), []);
  const totalTiles = allTiles.length;

  const [selectedRegion, setSelectedRegion] = useState<MosaicRegionId>("books");
  const [replayNonce, setReplayNonce] = useState(0);

  const baselineCount = Math.round(
    (CAMPAIGN_PROGRESS.baselinePercent / 100) * totalTiles
  );
  const donorTileContribution = confirmedAmount
    ? Math.min(
        totalTiles - baselineCount,
        Math.max(1, Math.round(confirmedAmount * TILES_PER_DT))
      )
    : 0;
  const targetTotalCount = Math.min(
    totalTiles,
    baselineCount + donorTileContribution
  );

  const [visibleColoredCount, setVisibleColoredCount] = useState<number>(
    baselineCount
  );

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReduced || donorTileContribution === 0) {
      setVisibleColoredCount(targetTotalCount);
      return;
    }

    setVisibleColoredCount(baselineCount);
    let current = baselineCount;
    const stepMs = Math.max(
      26,
      Math.min(85, Math.round(1250 / donorTileContribution))
    );

    const timer = window.setInterval(() => {
      current += 1;
      setVisibleColoredCount(current);
      if (current >= targetTotalCount) {
        window.clearInterval(timer);
      }
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [baselineCount, targetTotalCount, donorTileContribution, replayNonce]);

  const effectivePercent = Math.round((visibleColoredCount / totalTiles) * 100);

  const regionIcons: Record<MosaicRegionId, React.ReactNode> = {
    supplies: <PencilRuler className="w-4 h-4" />,
    books: <BookOpen className="w-4 h-4" />,
    bus: <Bus className="w-4 h-4" />,
    school: <School className="w-4 h-4" />,
  };

  const regionOrder: MosaicRegionId[] = ["supplies", "books", "bus", "school"];
  const activeRegionMeta = COPY.mosaic.regions[selectedRegion];
  const isRegionReached = effectivePercent >= activeRegionMeta.threshold;

  // Threshold checks aligned directly with the four collective unlock goals (F4)
  const litSupplies = effectivePercent >= COPY.mosaic.regions.supplies.threshold;
  const litBooks = effectivePercent >= COPY.mosaic.regions.books.threshold;
  const litBus = effectivePercent >= COPY.mosaic.regions.bus.threshold;
  const litSchool = effectivePercent >= COPY.mosaic.regions.school.threshold;

  const octOuter = useMemo(() => buildOctagonPoints(84), []);
  const octInner = useMemo(() => buildOctagonPoints(74), []);
  const octOuterSchool = useMemo(() => buildOctagonPoints(92), []);
  const octInnerSchool = useMemo(() => buildOctagonPoints(82), []);

  const shortTitles: Record<MosaicRegionId, { fr: string; ar: string }> = {
    supplies: { fr: "Fournitures", ar: "الأدوات" },
    books: { fr: "Livres", ar: "الكتب" },
    bus: { fr: "Transport", ar: "النقل" },
    school: { fr: "École", ar: "المدرسة" },
  };

  return (
    <section className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
      <div className="bg-white/97 border border-[#0E0868]/12 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header Bar */}
        <div className="p-6 sm:p-8 border-b border-[#0E0868]/10 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <div className="text-[11px] font-bold tracking-[0.14em] text-[#0077CC] uppercase mb-1.5">
              {COPY.mosaic.kicker[lang]}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0E0868]">
              {COPY.mosaic.title[lang]}
            </h2>
            <p className="text-sm text-[#232323]/75 mt-1.5 max-w-2xl leading-relaxed">
              {COPY.mosaic.subtitle[lang]}
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div className="text-start sm:text-end">
              <div className="text-xs font-semibold text-[#232323]/65">
                {COPY.mosaic.tilesColoredLabel[lang]}
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#0077CC] tabular-nums">
                {visibleColoredCount} / {totalTiles}
              </div>
            </div>

            <div className="h-10 w-px bg-[#0E0868]/12" aria-hidden="true" />

            <div className="text-start sm:text-end">
              <div className="text-xs font-semibold text-[#0077CC]">
                {COPY.mosaic.progressLabel[lang]}
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold text-[#0E0868] tabular-nums">
                {effectivePercent}%
              </div>
            </div>
          </div>
        </div>

        {/* Donor Tile-by-Tile Illumination Banner */}
        {confirmedAmount !== null && (
          <div className="bg-[#00AEEF]/10 border-b border-[#00AEEF]/25 px-6 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm font-bold text-[#0E0868]">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
              <span>
                {lang === "ar"
                  ? `${COPY.mosaic.joinedBanner[lang]} (+${donorTileContribution} قطعة زليج ملوّنة لمساهمتك البالغة ${formatCurrencyDT(
                      confirmedAmount,
                      lang
                    )})`
                  : `${COPY.mosaic.joinedBanner[lang]} (+${donorTileContribution} tesselles illuminées pour votre contribution de ${formatCurrencyDT(
                      confirmedAmount,
                      lang
                    )})`}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setReplayNonce((n) => n + 1)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#0077CC]/30 px-3.5 py-1.5 text-xs font-bold text-[#0077CC] hover:bg-[#F0F9FF] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>
                {lang === "ar" ? "إعادة عرض التلوين" : "Rejouer l'illumination"}
              </span>
            </button>
          </div>
        )}

        {/* Seamless Tunisian Zellige Mural + Framed Medallion Journey Elements */}
        <div className="bg-[#F6F2E9] p-4 sm:p-6">
          <div className="rounded-2xl overflow-hidden border-2 border-[#D8CEBA] shadow-inner bg-[#EFE9DC]">
            <svg
              viewBox="0 0 1200 480"
              className="w-full h-auto block select-none"
              role="img"
              aria-label={COPY.mosaic.title[lang]}
            >
              <defs>
                <filter id="medallionShadow" x="-15%" y="-15%" width="130%" height="130%">
                  <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#0E0868" floodOpacity="0.16" />
                </filter>
              </defs>

              <rect width="1200" height="480" fill="#EFE9DC" />

              {/* 1. Seamless Interlocking Zellige Tesserae Field */}
              {allTiles.map((tile, idx) => {
                const isColored = idx < visibleColoredCount;
                const isDonorTile =
                  donorTileContribution > 0 &&
                  idx >= baselineCount &&
                  idx < visibleColoredCount;

                const isSelectedZone = tile.region === selectedRegion;

                return (
                  <polygon
                    key={tile.id}
                    points={tile.points}
                    fill={isColored ? tile.vividFill : tile.mutedFill}
                    stroke={isDonorTile ? "#D4A03E" : "#EFE9DC"}
                    strokeWidth={isDonorTile ? 2.6 : 2.2}
                    strokeLinejoin="round"
                    onClick={() => setSelectedRegion(tile.region)}
                    className={`cursor-pointer ${isDonorTile ? "animate-tile-bloom" : ""}`}
                    style={{
                      transition:
                        "fill 420ms cubic-bezier(0.16, 1, 0.3, 1), opacity 250ms ease",
                      opacity: isSelectedZone || !isColored ? 1 : 0.86,
                    }}
                  />
                );
              })}

              {/* 2. Connecting Winding Journey Ribbon Between the 4 Medallions */}
              <g pointerEvents="none">
                <path
                  d="M 45 360 C 120 340, 145 250, 180 230 C 275 178, 360 250, 470 215 C 580 180, 650 260, 760 230 C 860 202, 920 245, 1020 205"
                  fill="none"
                  stroke="#EFE9DC"
                  strokeWidth="22"
                  strokeLinecap="round"
                />
                <path
                  d="M 45 360 C 120 340, 145 250, 180 230 C 275 178, 360 250, 470 215 C 580 180, 650 260, 760 230 C 860 202, 920 245, 1020 205"
                  fill="none"
                  stroke="#0E0868"
                  strokeWidth="12"
                  strokeLinecap="round"
                  opacity={effectivePercent >= 20 ? "0.92" : "0.35"}
                />
                <path
                  d="M 45 360 C 120 340, 145 250, 180 230 C 275 178, 360 250, 470 215 C 580 180, 650 260, 760 230 C 860 202, 920 245, 1020 205"
                  fill="none"
                  stroke="#00AEEF"
                  strokeWidth="3.5"
                  strokeDasharray="12 10"
                  strokeLinecap="round"
                  className="animate-ribbon-flow"
                />
              </g>

              {/* 3. MEDALLION 1 — FOURNITURES (Supplies: Notebook, Pencil, Ruler) */}
              <g
                transform="translate(180, 225)"
                onClick={() => setSelectedRegion("supplies")}
                className="cursor-pointer"
                filter="url(#medallionShadow)"
              >
                <polygon
                  points={octOuter}
                  fill="#FAF7F0"
                  stroke={
                    selectedRegion === "supplies"
                      ? "#0E0868"
                      : litSupplies
                        ? "#00AEEF"
                        : "#C9BFA9"
                  }
                  strokeWidth={selectedRegion === "supplies" ? "4" : "2.5"}
                  strokeLinejoin="round"
                />
                <polygon
                  points={octInner}
                  fill={litSupplies ? "#F0F9FF" : "#EFEAE0"}
                  stroke={litSupplies ? "#0077CC" : "#D4CBB8"}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />

                {/* Ceramic Inlay: Notebook + Pencil + Ruler */}
                <g style={{ transition: "all 420ms ease" }}>
                  {/* Notebook Cover & Pages */}
                  <polygon
                    points="-46,-18 6,-30 22,18 -30,30"
                    fill={litSupplies ? "#0E0868" : "#94A3B8"}
                    stroke="#FAF7F0"
                    strokeWidth="2"
                  />
                  <polygon
                    points="-40,-14 3,-25 16,14 -26,25"
                    fill={litSupplies ? "#FFFFFF" : "#E2E8F0"}
                  />
                  <line
                    x1="-28"
                    y1="-4"
                    x2="4"
                    y2="-12"
                    stroke={litSupplies ? "#00AEEF" : "#94A3B8"}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <line
                    x1="-24"
                    y1="7"
                    x2="8"
                    y2="-1"
                    stroke={litSupplies ? "#0077CC" : "#94A3B8"}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />

                  {/* Diagonal Pencil */}
                  <polygon
                    points="-4,26 40,-24 49,-15 5,35"
                    fill={litSupplies ? "#00AEEF" : "#A6B4C4"}
                    stroke="#FAF7F0"
                    strokeWidth="1.8"
                  />
                  <polygon
                    points="40,-24 49,-15 56,-28"
                    fill={litSupplies ? "#E2B17A" : "#CBD5E1"}
                  />
                  <polygon
                    points="51,-21 56,-28 53,-18"
                    fill={litSupplies ? "#0E0868" : "#64748B"}
                  />
                  <polygon
                    points="-11,33 -4,26 5,35 -2,42"
                    fill={litSupplies ? "#C82A45" : "#B8A9B0"}
                  />

                  {/* Golden Ruler */}
                  <polygon
                    points="-34,36 32,30 34,46 -32,52"
                    fill={litSupplies ? "#F5B82E" : "#CBD5E1"}
                    stroke="#FAF7F0"
                    strokeWidth="1.8"
                  />
                </g>

                {/* Cartouche Pill Label */}
                <g transform="translate(0, 96)">
                  <rect
                    x="-62"
                    y="-15"
                    width="124"
                    height="30"
                    rx="15"
                    fill={selectedRegion === "supplies" ? "#0E0868" : "#FAF7F0"}
                    stroke={litSupplies ? "#0077CC" : "#C9BFA9"}
                    strokeWidth="2"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill={selectedRegion === "supplies" ? "#FFFFFF" : "#0E0868"}
                    fontSize="12.5"
                    fontWeight="700"
                    fontFamily="Cairo, sans-serif"
                  >
                    {shortTitles.supplies[lang]} · 25%
                  </text>
                </g>
              </g>

              {/* 4. MEDALLION 2 — LIVRES (Books: Stack + Open Book + Ribbon) */}
              <g
                transform="translate(470, 205)"
                onClick={() => setSelectedRegion("books")}
                className="cursor-pointer"
                filter="url(#medallionShadow)"
              >
                <polygon
                  points={octOuter}
                  fill="#FAF7F0"
                  stroke={
                    selectedRegion === "books"
                      ? "#0E0868"
                      : litBooks
                        ? "#00AEEF"
                        : "#C9BFA9"
                  }
                  strokeWidth={selectedRegion === "books" ? "4" : "2.5"}
                  strokeLinejoin="round"
                />
                <polygon
                  points={octInner}
                  fill={litBooks ? "#F0F9FF" : "#EFEAE0"}
                  stroke={litBooks ? "#0077CC" : "#D4CBB8"}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />

                <g>
                  {/* Lower Closed Books Stack */}
                  <rect
                    x="-46"
                    y="24"
                    width="92"
                    height="15"
                    rx="3"
                    fill={litBooks ? "#0077CC" : "#A6B4C4"}
                    stroke="#FAF7F0"
                    strokeWidth="1.8"
                  />
                  <rect
                    x="-38"
                    y="9"
                    width="76"
                    height="15"
                    rx="3"
                    fill={litBooks ? "#0E0868" : "#94A3B8"}
                    stroke="#FAF7F0"
                    strokeWidth="1.8"
                  />

                  {/* Open Book Covers & Crisp Pages */}
                  <polygon
                    points="-50,-26 0,-12 -2,14 -52,0"
                    fill={litBooks ? "#0E0868" : "#94A3B8"}
                    stroke="#FAF7F0"
                    strokeWidth="1.8"
                  />
                  <polygon
                    points="0,-12 50,-26 52,0 2,14"
                    fill={litBooks ? "#0E0868" : "#94A3B8"}
                    stroke="#FAF7F0"
                    strokeWidth="1.8"
                  />
                  <polygon
                    points="-45,-32 0,-18 -1,8 -47,-6"
                    fill={litBooks ? "#FFFFFF" : "#E2E8F0"}
                  />
                  <polygon
                    points="0,-18 45,-32 47,-6 1,8"
                    fill={litBooks ? "#FFFFFF" : "#E2E8F0"}
                  />
                  <line
                    x1="-36"
                    y1="-20"
                    x2="-10"
                    y2="-12"
                    stroke={litBooks ? "#00AEEF" : "#94A3B8"}
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <line
                    x1="10"
                    y1="-12"
                    x2="36"
                    y2="-20"
                    stroke={litBooks ? "#0077CC" : "#94A3B8"}
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  {/* Heart-Rose Bookmark Ribbon */}
                  <polygon
                    points="-3,-18 4,-18 6,22 0,16 -6,22"
                    fill={litBooks ? "#C82A45" : "#B8A9B0"}
                  />
                </g>

                <g transform="translate(0, 96)">
                  <rect
                    x="-56"
                    y="-15"
                    width="112"
                    height="30"
                    rx="15"
                    fill={selectedRegion === "books" ? "#0E0868" : "#FAF7F0"}
                    stroke={litBooks ? "#0077CC" : "#C9BFA9"}
                    strokeWidth="2"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill={selectedRegion === "books" ? "#FFFFFF" : "#0E0868"}
                    fontSize="12.5"
                    fontWeight="700"
                    fontFamily="Cairo, sans-serif"
                  >
                    {shortTitles.books[lang]} · 55%
                  </text>
                </g>
              </g>

              {/* 5. MEDALLION 3 — TRANSPORT (School Bus) */}
              <g
                transform="translate(755, 225)"
                onClick={() => setSelectedRegion("bus")}
                className="cursor-pointer"
                filter="url(#medallionShadow)"
              >
                <polygon
                  points={octOuter}
                  fill="#FAF7F0"
                  stroke={
                    selectedRegion === "bus"
                      ? "#0E0868"
                      : litBus
                        ? "#00AEEF"
                        : "#C9BFA9"
                  }
                  strokeWidth={selectedRegion === "bus" ? "4" : "2.5"}
                  strokeLinejoin="round"
                />
                <polygon
                  points={octInner}
                  fill={litBus ? "#FFFDF5" : "#EFEAE0"}
                  stroke={litBus ? "#E0A82E" : "#D4CBB8"}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />

                <g>
                  {/* Road Ground Strip inside Medallion */}
                  <line
                    x1="-56"
                    y1="34"
                    x2="56"
                    y2="34"
                    stroke={litBus ? "#0E0868" : "#94A3B8"}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {/* School Bus Chassis & Upper Cabin */}
                  <polygon
                    points="-54,-4 38,-4 52,12 52,26 -54,26"
                    fill={litBus ? "#F5B82E" : "#D3CFC4"}
                    stroke="#FAF7F0"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points="-50,-28 32,-28 44,-4 -50,-4"
                    fill={litBus ? "#F5B82E" : "#D3CFC4"}
                    stroke="#FAF7F0"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                  {/* Roof Cap & Cyan Stripe */}
                  <rect
                    x="-50"
                    y="-33"
                    width="82"
                    height="6"
                    rx="2"
                    fill={litBus ? "#0E0868" : "#94A3B8"}
                  />
                  <rect
                    x="-54"
                    y="1"
                    width="100"
                    height="7"
                    fill={litBus ? "#00AEEF" : "#A6B4C4"}
                  />
                  {/* Windows */}
                  <rect
                    x="-42"
                    y="-22"
                    width="18"
                    height="14"
                    rx="2"
                    fill={litBus ? "#FFFFFF" : "#F1F5F9"}
                  />
                  <rect
                    x="-19"
                    y="-22"
                    width="18"
                    height="14"
                    rx="2"
                    fill={litBus ? "#FFFFFF" : "#F1F5F9"}
                  />
                  <polygon
                    points="4,-22 28,-22 36,-8 4,-8"
                    fill={litBus ? "#FFFFFF" : "#F1F5F9"}
                  />
                  {/* Headlight */}
                  <rect
                    x="46"
                    y="12"
                    width="6"
                    height="8"
                    rx="2"
                    fill={litBus ? "#FEF3C7" : "#F1F5F9"}
                  />
                  {/* Twin Wheels */}
                  <circle
                    cx="-28"
                    cy="27"
                    r="11"
                    fill={litBus ? "#0E0868" : "#64748B"}
                    stroke="#FAF7F0"
                    strokeWidth="2"
                  />
                  <circle cx="-28" cy="27" r="4.5" fill="#FAF7F0" />
                  <circle
                    cx="26"
                    cy="27"
                    r="11"
                    fill={litBus ? "#0E0868" : "#64748B"}
                    stroke="#FAF7F0"
                    strokeWidth="2"
                  />
                  <circle cx="26" cy="27" r="4.5" fill="#FAF7F0" />
                </g>

                <g transform="translate(0, 96)">
                  <rect
                    x="-62"
                    y="-15"
                    width="124"
                    height="30"
                    rx="15"
                    fill={selectedRegion === "bus" ? "#0E0868" : "#FAF7F0"}
                    stroke={litBus ? "#0077CC" : "#C9BFA9"}
                    strokeWidth="2"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill={selectedRegion === "bus" ? "#FFFFFF" : "#0E0868"}
                    fontSize="12.5"
                    fontWeight="700"
                    fontFamily="Cairo, sans-serif"
                  >
                    {shortTitles.bus[lang]} · 80%
                  </text>
                </g>
              </g>

              {/* 6. MEDALLION 4 — ÉCOLE (Destination Schoolhouse) */}
              <g
                transform="translate(1035, 195)"
                onClick={() => setSelectedRegion("school")}
                className="cursor-pointer"
                filter="url(#medallionShadow)"
              >
                <polygon
                  points={octOuterSchool}
                  fill="#FAF7F0"
                  stroke={
                    selectedRegion === "school"
                      ? "#0E0868"
                      : litSchool
                        ? "#D4A03E"
                        : "#C9BFA9"
                  }
                  strokeWidth={selectedRegion === "school" ? "4.5" : "2.8"}
                  strokeLinejoin="round"
                />
                <polygon
                  points={octInnerSchool}
                  fill={litSchool ? "#FFFBEB" : "#EFEAE0"}
                  stroke={litSchool ? "#D4A03E" : "#D4CBB8"}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />

                <g>
                  {/* Side Wings */}
                  <rect
                    x="-62"
                    y="2"
                    width="34"
                    height="38"
                    fill={litSchool ? "#FFFFFF" : "#E2E8F0"}
                    stroke={litSchool ? "#0E0868" : "#94A3B8"}
                    strokeWidth="2"
                  />
                  <rect
                    x="28"
                    y="2"
                    width="34"
                    height="38"
                    fill={litSchool ? "#FFFFFF" : "#E2E8F0"}
                    stroke={litSchool ? "#0E0868" : "#94A3B8"}
                    strokeWidth="2"
                  />
                  <polygon
                    points="-66,2 -45,-16 -26,2"
                    fill={litSchool ? "#00AEEF" : "#A6B4C4"}
                  />
                  <polygon
                    points="26,2 45,-16 66,2"
                    fill={litSchool ? "#00AEEF" : "#A6B4C4"}
                  />

                  {/* Main Central School Hall */}
                  <rect
                    x="-28"
                    y="-16"
                    width="56"
                    height="56"
                    fill={litSchool ? "#FFFFFF" : "#E2E8F0"}
                    stroke={litSchool ? "#0E0868" : "#94A3B8"}
                    strokeWidth="2"
                  />
                  <polygon
                    points="-34,-16 0,-42 34,-16"
                    fill={litSchool ? "#0077CC" : "#94A3B8"}
                  />
                  {/* Bell Gable & Golden Clock */}
                  <rect
                    x="-11"
                    y="-52"
                    width="22"
                    height="18"
                    fill={litSchool ? "#FFFFFF" : "#E2E8F0"}
                    stroke={litSchool ? "#0E0868" : "#94A3B8"}
                    strokeWidth="1.6"
                  />
                  <polygon
                    points="-14,-52 0,-64 14,-52"
                    fill={litSchool ? "#0E0868" : "#64748B"}
                  />
                  <circle
                    cx="0"
                    cy="-43"
                    r="5.5"
                    fill={litSchool ? "#F5B82E" : "#CBD5E1"}
                  />
                  {/* Arched Doorway & Lit Classroom Windows */}
                  <rect
                    x="-9"
                    y="16"
                    width="18"
                    height="24"
                    rx="2"
                    fill={litSchool ? "#0E0868" : "#94A3B8"}
                  />
                  <rect
                    x="-20"
                    y="-6"
                    width="10"
                    height="14"
                    fill={litSchool ? "#FDE68A" : "#CBD5E1"}
                  />
                  <rect
                    x="10"
                    y="-6"
                    width="10"
                    height="14"
                    fill={litSchool ? "#FDE68A" : "#CBD5E1"}
                  />
                  <rect
                    x="-50"
                    y="12"
                    width="10"
                    height="14"
                    fill={litSchool ? "#FDE68A" : "#CBD5E1"}
                  />
                  <rect
                    x="40"
                    y="12"
                    width="10"
                    height="14"
                    fill={litSchool ? "#FDE68A" : "#CBD5E1"}
                  />
                  {/* Heart Rose Crest */}
                  <polygon
                    points="0,3 5,8 0,13 -5,8"
                    fill={litSchool ? "#C82A45" : "#B8A9B0"}
                  />
                </g>

                <g transform="translate(0, 106)">
                  <rect
                    x="-58"
                    y="-15"
                    width="116"
                    height="30"
                    rx="15"
                    fill={selectedRegion === "school" ? "#0E0868" : "#FAF7F0"}
                    stroke={litSchool ? "#D4A03E" : "#C9BFA9"}
                    strokeWidth="2"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill={selectedRegion === "school" ? "#FFFFFF" : "#0E0868"}
                    fontSize="12.5"
                    fontWeight="700"
                    fontFamily="Cairo, sans-serif"
                  >
                    {shortTitles.school[lang]} · 100%
                  </text>
                </g>
              </g>
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mt-3 text-xs text-[#232323]/75">
            <span>{COPY.mosaic.exploreHint[lang]}</span>
            <span className="font-semibold text-[#0077CC]">
              {COPY.mosaic.tilesRuleNote[lang]}
            </span>
          </div>
        </div>

        {/* Clean Pillar Explorer & Action Row */}
        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border-t border-[#0E0868]/10 bg-white">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap gap-2">
              {regionOrder.map((rId) => {
                const meta = COPY.mosaic.regions[rId];
                const reached = effectivePercent >= meta.threshold;
                const active = selectedRegion === rId;
                return (
                  <button
                    key={rId}
                    type="button"
                    onClick={() => setSelectedRegion(rId)}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? "bg-[#0E0868] text-white"
                        : reached
                          ? "bg-[#00AEEF]/12 text-[#0E0868] hover:bg-[#00AEEF]/20"
                          : "bg-[#F8FAFC] text-[#232323]/80 border border-[#0E0868]/15 hover:border-[#00AEEF]"
                    }`}
                  >
                    {regionIcons[rId]}
                    <span>{meta.title[lang]}</span>
                    <span className="tabular-nums opacity-75">
                      · {meta.threshold}%
                    </span>
                    {reached ? (
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? "text-[#00AEEF]" : "text-[#0077CC]"
                        }`}
                        aria-label={COPY.mosaic.unlockedTag[lang]}
                      />
                    ) : (
                      <Lock
                        className="w-3.5 h-3.5 shrink-0 opacity-60"
                        aria-label={COPY.mosaic.lockedTag[lang]}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div key={selectedRegion} className="pt-1 space-y-1.5 animate-stage-enter">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#0E0868]">
                  {activeRegionMeta.title[lang]}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold ${
                    isRegionReached ? "text-[#0077CC]" : "text-[#232323]/65"
                  }`}
                >
                  <span>·</span>
                  {isRegionReached
                    ? COPY.mosaic.statusTiers.verified[lang]
                    : effectivePercent >= activeRegionMeta.threshold - 20
                      ? COPY.mosaic.statusTiers.pursued[lang]
                      : COPY.mosaic.statusTiers.intended[lang]}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#232323]/80 leading-relaxed max-w-2xl">
                {activeRegionMeta.desc[lang]}
              </p>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col items-stretch lg:items-end justify-center gap-3">
            <button
              type="button"
              onClick={onContinueToDestination}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0077CC] hover:bg-[#0062A8] text-white font-semibold text-sm px-6 py-3.5 min-h-[46px] shadow-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{COPY.mosaic.continueToFinishBtn[lang]}</span>
              <ArrowRight
                className={`w-4 h-4 ${lang === "ar" ? "rotate-180" : ""}`}
              />
            </button>
            <p className="text-[11px] text-[#232323]/65 leading-relaxed lg:text-end">
              {COPY.mosaic.honestyNote[lang]}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
