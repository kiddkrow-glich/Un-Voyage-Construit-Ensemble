import React from "react";
import type { Language } from "../types/journey";

interface SosLogoProps {
  lang: Language;
  variant?: "default" | "light";
  className?: string;
}

/**
 * Renders the authentic SOS Villages d'Enfants Tunisie brand assets
 * sourced directly from https://www.sosve.tn/ without distortion or recoloring.
 */
export const SosLogo: React.FC<SosLogoProps> = ({
  lang,
  variant = "default",
  className = "",
}) => {
  if (lang === "ar") {
    if (variant === "light") {
      return (
        <div className={`inline-flex items-center select-none ${className}`}>
          <img
            src="/assets/brand/sos_logo_ar.png"
            alt="قرى الأطفال س و س تونس"
            referrerPolicy="no-referrer"
            className="h-10 sm:h-11 w-auto object-contain"
          />
        </div>
      );
    }

    return (
      <div
        className={`inline-flex items-center gap-2.5 select-none ${className}`}
      >
        <img
          src="/assets/brand/sos_icon.png"
          alt="قرى الأطفال س و س تونس"
          referrerPolicy="no-referrer"
          className="h-9 sm:h-10 w-auto object-contain shrink-0"
        />
        <div className="leading-tight">
          <div className="text-sm sm:text-base font-extrabold text-[#0077CC] whitespace-nowrap">
            قرى الأطفال SOS تونس
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src={
          variant === "light"
            ? "/assets/brand/sos_icon_white.png"
            : "/assets/brand/sos_logo_fr.png"
        }
        alt="SOS Villages d'Enfants Tunisie"
        referrerPolicy="no-referrer"
        className="h-9 sm:h-10 w-auto object-contain shrink-0"
      />
    </div>
  );
};
