import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bus,
  ChevronDown,
  ChevronUp,
  Compass,
  PencilRuler,
} from "lucide-react";
import { COPY } from "../i18n/translations";
import type { JourneySceneId, Language } from "../types/journey";

interface JourneyHudProps {
  lang: Language;
  activeScene: "departure" | "stop-supplies" | "stop-books" | "stop-bus";
  onSelectScene: (scene: JourneySceneId) => void;
}

const STOPS: Array<{
  id: "departure" | "stop-supplies" | "stop-books" | "stop-bus";
  next: JourneySceneId;
  prev: JourneySceneId;
}> = [
  { id: "departure", prev: "boarding", next: "stop-supplies" },
  { id: "stop-supplies", prev: "departure", next: "stop-books" },
  { id: "stop-books", prev: "stop-supplies", next: "stop-bus" },
  { id: "stop-bus", prev: "stop-books", next: "mosaic" },
];

export const JourneyHud: React.FC<JourneyHudProps> = ({
  lang,
  activeScene,
  onSelectScene,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const currentIdx = STOPS.findIndex((s) => s.id === activeScene);
  const currentMeta = STOPS[currentIdx] ?? STOPS[0];

  const getStopIcon = (id: string) => {
    switch (id) {
      case "departure":
        return <Compass className="w-4 h-4" />;
      case "stop-supplies":
        return <PencilRuler className="w-4 h-4" />;
      case "stop-books":
        return <BookOpen className="w-4 h-4" />;
      case "stop-bus":
        return <Bus className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const sceneContent = COPY.journey.scenes[activeScene];

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(940px,94vw)] pointer-events-auto">
      {/* Collapse / Zen 3D Inspection Toggle */}
      <div className="flex justify-center mb-2">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-[#0E0868]/15 shadow-md px-4 py-1.5 text-xs font-semibold text-[#0E0868] hover:bg-[#F0F9FF] transition-colors cursor-pointer"
        >
          {collapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-[#0077CC]" />
              <span>{COPY.journey.toggleHudShow[lang]}</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-[#0077CC]" />
              <span>{COPY.journey.toggleHudHide[lang]}</span>
            </>
          )}
        </button>
      </div>

      {/* Unified Bottom Dock (solid/high-opacity surface — zero backdrop-filter over WebGL!) */}
      {!collapsed && (
        <div className="bg-white/96 border border-[#0E0868]/12 rounded-3xl shadow-2xl p-4 sm:p-6 space-y-4">
          {/* Step Navigation Tabs */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
            <div className="flex items-center gap-1.5">
              {STOPS.map((stop) => {
                const isActive = stop.id === activeScene;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => onSelectScene(stop.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? "bg-[#0E0868] text-white"
                        : "bg-[#F8FAFC] text-[#0E0868] hover:bg-[#00AEEF]/15"
                    }`}
                  >
                    {getStopIcon(stop.id)}
                    <span>{COPY.journey.scenes[stop.id].label[lang]}</span>
                  </button>
                );
              })}
            </div>
            <span className="hidden md:inline text-[11px] text-[#232323]/60 whitespace-nowrap shrink-0">
              {COPY.journey.dragHint[lang]}
            </span>
          </div>

          {/* Active Stop Narrative */}
          <div className="space-y-3">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0E0868]">
              {sceneContent.title[lang]}
            </h2>
            <p className="text-xs sm:text-sm text-[#232323]/85 leading-relaxed">
              {sceneContent.body[lang]}
            </p>

            {/* 1 DT 3-Step Operation integrated directly into Departure scene */}
            {activeScene === "departure" && (
              <div className="pt-1">
                <div className="text-xs font-bold text-[#0077CC] mb-2">
                  {COPY.journey.scenes.departure.stepsTitle[lang]}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {COPY.journey.scenes.departure.steps.map((st) => (
                    <div
                      key={st.num}
                      className="rounded-2xl bg-[#F8FAFC] border border-[#0E0868]/10 p-3"
                    >
                      <div className="text-[11px] font-extrabold text-[#00AEEF]">
                        {st.num}. {st.title[lang]}
                      </div>
                      <p className="text-xs text-[#232323]/80 mt-0.5 leading-snug">
                        {st.desc[lang]}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer Prev / Next Controls */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#0E0868]/10">
            <button
              type="button"
              onClick={() => onSelectScene(currentMeta.prev)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#0E0868]/15 bg-white hover:bg-[#F8FAFC] text-[#0E0868] text-xs font-semibold px-4 py-2 transition-colors cursor-pointer"
            >
              <ArrowLeft
                className={`w-3.5 h-3.5 ${lang === "ar" ? "rotate-180" : ""}`}
              />
              <span>{COPY.journey.prevBtn[lang]}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectScene(currentMeta.next)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0077CC] hover:bg-[#0062A8] text-white text-xs sm:text-sm font-semibold px-5 py-2 transition-colors cursor-pointer"
            >
              <span>{COPY.journey.nextBtn[lang]}</span>
              <ArrowRight
                className={`w-4 h-4 ${lang === "ar" ? "rotate-180" : ""}`}
              />
            </button>
          </div>

          <p className="text-[11px] text-[#232323]/60 text-center pt-1">
            {COPY.disclaimer[lang]}
          </p>
        </div>
      )}
    </div>
  );
};
