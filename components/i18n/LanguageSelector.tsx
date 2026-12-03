"use client";

import { useRef } from "react";
import { Icon } from "@/app/ui-icon";
import { LOCALE_META, SUPPORTED_LOCALES, type Locale } from "@/lib/i18n/config";
import { useI18n } from "./LanguageProvider";

interface LanguageSelectorProps {
  variant?: "icon" | "pill" | "footer";
  className?: string;
}

export function LanguageSelector({
  variant = "pill",
  className = "",
}: LanguageSelectorProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { locale, meta, t, isAuto, detectedCountry, setLocale, resetAutoLocale } =
    useI18n();

  const openModal = () => {
    dialogRef.current?.showModal();
  };

  const closeModal = () => {
    dialogRef.current?.close();
  };

  const handleSelect = (code: Locale) => {
    setLocale(code);
    closeModal();
  };

  const handleResetAuto = async () => {
    await resetAutoLocale();
    closeModal();
  };

  return (
    <>
      {variant === "icon" && (
        <button
          type="button"
          onClick={openModal}
          aria-label={`${t.language}: ${meta.nativeName}`}
          title={`${t.language}: ${meta.nativeName}`}
          className={`grid h-6 w-6 sm:h-7 sm:w-7 cursor-pointer place-items-center rounded-lg bg-zinc-100 text-[11px] font-extrabold text-teal-700 transition hover:bg-teal-100 ${className}`}
        >
          <span aria-hidden="true">{meta.flag}</span>
        </button>
      )}

      {variant === "pill" && (
        <button
          type="button"
          onClick={openModal}
          aria-label={`${t.language}: ${meta.nativeName}`}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-[#06373b] font-bold text-xs shadow-md hover:bg-teal-50 transition cursor-pointer ${className}`}
        >
          <span aria-hidden="true">{meta.flag}</span>
          <span>{meta.code.toUpperCase()}</span>
          <Icon name="chevronDown" className="w-3.5 h-3.5 text-teal-700" />
        </button>
      )}

      {variant === "footer" && (
        <button
          type="button"
          onClick={openModal}
          aria-label={`${t.language}: ${meta.nativeName}`}
          className={`inline-flex items-center gap-2 rounded-xl border border-slate-700/90 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-teal-500/60 hover:text-white cursor-pointer ${className}`}
        >
          <Icon name="globe" className="w-3.5 h-3.5 text-teal-400" />
          <span aria-hidden="true">{meta.flag}</span>
          <span>{meta.nativeName}</span>
          {isAuto && (
            <span className="rounded bg-teal-500/20 px-1.5 py-0.5 text-[10px] font-bold text-teal-300">
              {detectedCountry ? `Auto · ${detectedCountry}` : "Auto"}
            </span>
          )}
          <Icon name="chevronDown" className="w-3 h-3 text-slate-400" />
        </button>
      )}

      <dialog
        ref={dialogRef}
        onClick={(e) => {
          if (e.target === dialogRef.current) closeModal();
        }}
        className="m-auto w-[min(92vw,460px)] rounded-3xl border border-zinc-200 bg-white p-5 sm:p-6 text-[#06373b] shadow-2xl backdrop:bg-black/45 backdrop:backdrop-blur-xs"
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-zinc-100">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-teal-50 text-teal-700">
              <Icon name="globe" className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#06373b]">{t.language}</h2>
              {isAuto && (
                <p className="text-[11px] font-medium text-teal-700">
                  {t.autoDetectedHint}
                  {detectedCountry ? ` (${detectedCountry})` : ""}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={closeModal}
            aria-label={t.close}
            className="grid h-8 w-8 place-items-center rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
          >
            <Icon name="close" className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SUPPORTED_LOCALES.map((code) => {
            const item = LOCALE_META[code];
            const active = locale === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => handleSelect(code)}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                  active
                    ? "border-teal-500 bg-teal-50/80 text-teal-950 shadow-xs"
                    : "border-zinc-200 bg-zinc-50/70 text-zinc-700 hover:border-teal-300 hover:bg-white"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="text-lg leading-none" aria-hidden="true">
                    {item.flag}
                  </span>
                  <span className="flex flex-col min-w-0">
                    <span className="text-sm font-bold truncate">{item.nativeName}</span>
                    <span className="text-[11px] text-zinc-500">{item.name}</span>
                  </span>
                </span>
                {active && (
                  <span className="text-xs font-black text-teal-600 shrink-0">✓</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleResetAuto}
            className="text-xs font-bold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
          >
            {t.autoDetect}
          </button>
          <button
            type="button"
            onClick={closeModal}
            className="px-4 py-1.5 rounded-full bg-zinc-100 text-xs font-bold text-zinc-700 hover:bg-zinc-200 cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </dialog>
    </>
  );
}
