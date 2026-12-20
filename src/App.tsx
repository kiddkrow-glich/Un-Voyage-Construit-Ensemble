import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, ExternalLink, MessageCircleHeart, Ticket } from "lucide-react";
import { BoardingPassSlash } from "./components/BoardingPassSlash";
import { FinalDestination } from "./components/FinalDestination";
import { JourneyHud } from "./components/JourneyHud";
import { LivingMosaic } from "./components/LivingMosaic";
import { ReceiptScanner } from "./components/ReceiptScanner";
import { SosChatDrawer } from "./components/SosChatDrawer";
import { SosLogo } from "./components/SosLogo";
import { COPY, OFFICIAL_SOS_URL } from "./i18n/translations";
import { JourneyWorld3D } from "./three/JourneyWorld3D";
import type { ContributionResult, JourneySceneId, Language } from "./types/journey";

export function App() {
  const [lang, setLang] = useState<Language>("fr");
  const [activeScene, setActiveScene] = useState<JourneySceneId>("checkin");
  const [confirmedAmount, setConfirmedAmount] = useState<number | null>(null);
  const [contribution, setContribution] = useState<ContributionResult | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const scannerSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const handleOpenScanner = () => {
    setActiveScene("checkin");
    setShowScanner(true);
    window.setTimeout(() => {
      scannerSectionRef.current?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "center",
      });
    }, 60);
  };

  const handleAmountConfirmed = (amount: number, result: ContributionResult | null) => {
    setConfirmedAmount(amount);
    setContribution(result);
    setShowScanner(false);
    setActiveScene("boarding");
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  };

  const handleSlashComplete = () => {
    setActiveScene("departure");
  };

  const handleRestart = () => {
    setConfirmedAmount(null);
    setContribution(null);
    setShowScanner(true);
    setActiveScene("checkin");
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  };

  const isJourneyStopScene =
    activeScene === "departure" ||
    activeScene === "stop-supplies" ||
    activeScene === "stop-books" ||
    activeScene === "stop-bus";

  const activeNavGroup: "checkin" | "journey" | "mosaic" | "destination" =
    activeScene === "checkin" || activeScene === "boarding"
      ? "checkin"
      : isJourneyStopScene
        ? "journey"
        : activeScene === "mosaic"
          ? "mosaic"
          : "destination";

  return (
    <div className="relative min-h-screen flex flex-col text-[#232323]">
      {/* Persistent Full-Viewport 3D Journey World */}
      <div className="fixed inset-0 z-0">
        <JourneyWorld3D
          activeScene={activeScene}
          reducedMotion={reducedMotion}
          onSelectStop={(stopId) => setActiveScene(stopId)}
        />
      </div>

      {/* Top Navigation Bar (SOS Cyan Charter Strip + Clean 3-Zone Header) */}
      <header className="sticky top-0 z-30 bg-white/97 border-b border-[#0E0868]/10">
        <div className="bg-[#00AEEF] text-[#0E0868] px-4 py-1 text-center text-[11px] sm:text-xs font-bold leading-snug">
          <span className="inline-block max-w-6xl truncate align-bottom">
            {COPY.brand.charterStrip[lang]}
          </span>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Official SOS Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveScene("checkin")}
            className="text-start cursor-pointer shrink-0"
          >
            <SosLogo lang={lang} />
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#0E0868]/75"
          >
            <button
              type="button"
              onClick={() => setActiveScene("checkin")}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeNavGroup === "checkin"
                  ? "border-[#00AEEF] text-[#0E0868]"
                  : "border-transparent hover:text-[#0E0868]"
              }`}
            >
              {COPY.nav.checkin[lang]}
            </button>

            <button
              type="button"
              onClick={() => setActiveScene("departure")}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeNavGroup === "journey"
                  ? "border-[#00AEEF] text-[#0E0868]"
                  : "border-transparent hover:text-[#0E0868]"
              }`}
            >
              {COPY.nav.journey[lang]}
            </button>

            <button
              type="button"
              onClick={() => setActiveScene("mosaic")}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeNavGroup === "mosaic"
                  ? "border-[#00AEEF] text-[#0E0868]"
                  : "border-transparent hover:text-[#0E0868]"
              }`}
            >
              {COPY.nav.mosaic[lang]}
            </button>

            <button
              type="button"
              onClick={() => setActiveScene("destination")}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeNavGroup === "destination"
                  ? "border-[#00AEEF] text-[#0E0868]"
                  : "border-transparent hover:text-[#0E0868]"
              }`}
            >
              {COPY.nav.destination[lang]}
            </button>
          </nav>

          {/* Zone 3: Bilingual FR / AR Switcher */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="inline-flex items-center rounded-full bg-[#F8FAFC] border border-[#0E0868]/15 p-0.5"
              role="group"
              aria-label="Language selector"
            >
              <button
                type="button"
                onClick={() => setLang("fr")}
                className={`rounded-full px-3 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  lang === "fr"
                    ? "bg-[#0E0868] text-white"
                    : "text-[#0E0868]/75 hover:text-[#0E0868]"
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => setLang("ar")}
                className={`rounded-full px-3 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  lang === "ar"
                    ? "bg-[#0E0868] text-white"
                    : "text-[#0E0868]/75 hover:text-[#0E0868]"
                }`}
              >
                العربية
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Quick Navigation Strip */}
        <div className="md:hidden border-t border-[#0E0868]/8 px-3 py-1.5 flex items-center gap-3 overflow-x-auto text-xs font-semibold">
          {(
            [
              ["checkin", COPY.nav.checkin[lang]],
              ["departure", COPY.nav.journey[lang]],
              ["mosaic", COPY.nav.mosaic[lang]],
              ["destination", COPY.nav.destination[lang]],
            ] as Array<[JourneySceneId, string]>
          ).map(([id, label]) => {
            const isSelected =
              (id === "checkin" && activeNavGroup === "checkin") ||
              (id === "departure" && activeNavGroup === "journey") ||
              (id === "mosaic" && activeNavGroup === "mosaic") ||
              (id === "destination" && activeNavGroup === "destination");
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveScene(id)}
                className={`whitespace-nowrap shrink-0 px-2.5 py-1 rounded-full cursor-pointer ${
                  isSelected
                    ? "bg-[#0E0868] text-white"
                    : "text-[#0E0868]/75"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Layer */}
      <main className="relative z-10 flex-1 flex flex-col justify-between pointer-events-none">
        {/* SCENE 01 — CHECK-IN & RECEIPT SCANNER */}
        {activeScene === "checkin" && (
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16 space-y-10 pointer-events-auto">
            <div className="max-w-xl bg-white/92 border border-[#0E0868]/10 rounded-3xl shadow-xl p-6 sm:p-8 space-y-5">
              <div className="text-xs sm:text-sm font-bold text-[#0077CC] tracking-wide">
                {COPY.hero.tagline[lang]}
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#0E0868] leading-[1.15]">
                {COPY.hero.headline[lang]}
              </h1>

              <p className="text-sm sm:text-base text-[#232323]/80 leading-relaxed">
                {COPY.hero.supporting[lang]}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={handleOpenScanner}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0077CC] hover:bg-[#0062A8] text-white font-semibold text-sm sm:text-base px-6 py-3 shadow-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Ticket className="w-4 h-4" />
                  <span>{COPY.hero.primaryCta[lang]}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveScene("mosaic")}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0E0868] hover:text-[#0077CC] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{COPY.hero.secondaryLink[lang]}</span>
                  <ArrowRight
                    className={`w-4 h-4 ${lang === "ar" ? "rotate-180" : ""}`}
                  />
                </button>
              </div>

              <p className="text-xs text-[#232323]/65 pt-2 border-t border-[#0E0868]/10">
                {COPY.hero.noDonationNotice[lang]}
              </p>
            </div>

            {showScanner && (
              <div ref={scannerSectionRef} className="pt-2 animate-stage-enter">
                <ReceiptScanner
                  lang={lang}
                  onConfirmAmount={handleAmountConfirmed}
                />
              </div>
            )}

            {/* F5 — Concise 3-Step Opération 1 Dinar Summary on Check-In */}
            <section
              aria-label={COPY.hero.operationTitle[lang]}
              className="max-w-5xl bg-white/94 border border-[#0E0868]/10 rounded-3xl shadow-lg p-6 sm:p-7 space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#0077CC] tracking-wide">
                    {COPY.journey.scenes.departure.stepsTitle[lang]}
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#0E0868]">
                    {COPY.hero.operationTitle[lang]}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#232323]/80 max-w-3xl leading-relaxed">
                    {COPY.hero.operationLead[lang]}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setChatOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#0077CC]/30 bg-[#F8FAFC] hover:bg-[#F0F9FF] text-[#0077CC] text-xs font-bold px-4 py-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
                >
                  <MessageCircleHeart className="w-3.5 h-3.5" />
                  <span>{COPY.chat.launcherLabel[lang]}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                {COPY.journey.scenes.departure.steps.map((step) => (
                  <div
                    key={step.num}
                    className="rounded-2xl bg-[#F8FAFC] border border-[#0E0868]/10 p-4 space-y-1"
                  >
                    <div className="text-xs font-extrabold text-[#0077CC] tabular-nums">
                      {step.num} · {step.title[lang]}
                    </div>
                    <p className="text-xs sm:text-sm text-[#232323]/80 leading-relaxed">
                      {step.desc[lang]}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* SCENE 02 — BOARDING PASS & SLASH TO START THE JOURNEY */}
        {activeScene === "boarding" && (
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 pointer-events-auto animate-stage-enter">
            <BoardingPassSlash
              lang={lang}
              amount={confirmedAmount ?? 1}
              onStartJourney={handleSlashComplete}
            />
          </div>
        )}

        {/* SCENES 03 & 04 — 3D JOURNEY WITH BOTTOM COLLAPSIBLE HUD */}
        {isJourneyStopScene && (
          <div className="flex-1 relative">
            <JourneyHud
              lang={lang}
              activeScene={
                activeScene as
                  | "departure"
                  | "stop-supplies"
                  | "stop-books"
                  | "stop-bus"
              }
              onSelectScene={(next) => setActiveScene(next)}
            />
          </div>
        )}

        {/* SCENE 05 — THE LIVING MOSAIC */}
        {activeScene === "mosaic" && (
          <div className="w-full py-6 sm:py-10 pointer-events-auto animate-stage-enter">
            <LivingMosaic
              lang={lang}
              confirmedAmount={confirmedAmount}
              contribution={contribution}
              onContinueToDestination={() => setActiveScene("destination")}
            />
          </div>
        )}

        {/* SCENE 06 — FINAL SCHOOL DESTINATION & PERSONALIZED THANK-YOU */}
        {activeScene === "destination" && (
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 pointer-events-auto animate-stage-enter">
            <FinalDestination
              lang={lang}
              amount={confirmedAmount ?? 1}
              onRestart={handleRestart}
            />
          </div>
        )}

        {/* Persistent Prototype Disclosure & Official SOS Footer */}
        <footer
          className={`relative z-20 pointer-events-auto bg-white/95 border-t border-[#0E0868]/10 ${
            isJourneyStopScene ? "hidden" : "block"
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-4">
                <SosLogo lang={lang} />
                <p className="text-xs text-[#232323]/75 max-w-xl leading-relaxed">
                  {COPY.footer.aboutDesc[lang]}
                </p>
              </div>

              <a
                href={OFFICIAL_SOS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0077CC]/30 bg-[#F8FAFC] hover:bg-[#F0F9FF] text-[#0077CC] text-xs font-bold px-4 py-2 transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
              >
                <span>{COPY.footer.officialLinkLabel[lang]}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="pt-3 border-t border-[#0E0868]/10 text-[11px] sm:text-xs text-[#232323]/65 text-center">
              {COPY.disclaimer[lang]}
            </div>
          </div>
        </footer>
      </main>

      {/* F6 — Grounded French & Arabic SOS Assistant Drawer */}
      <SosChatDrawer
        lang={lang}
        isOpen={chatOpen}
        onToggle={setChatOpen}
        compactTopOnMobile={isJourneyStopScene}
      />
    </div>
  );
}

export default App;
