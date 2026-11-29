"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

import { CARD } from "../shared";
import { useSceneClock } from "./use-scene-clock";

/**
 * The Kleinunternehmer step, with the two switches the app has under Tax settings made
 * real. Once on screen it plays the setup itself (the rate's column leaves the PDF, then
 * the § 19 note arrives), and after that the switches are the reader's to flip. Reduced
 * Motion starts on the finished setup.
 *
 * The rate stays 0 throughout, as a small business's does: the switch only decides
 * whether the PDF prints the column, so the total never changes.
 */
export function GermanTaxSettingsScene() {
  const { ref, elapsedMs } = useSceneClock({ durationMs: NOTE_SHOWN_AT_MS });

  const [rateOverride, setRateOverride] = useState<boolean | null>(null);

  const [noteOverride, setNoteOverride] = useState<boolean | null>(null);

  const isRateShown = rateOverride ?? elapsedMs < RATE_HIDDEN_AT_MS;

  const isNoteShown = noteOverride ?? elapsedMs >= NOTE_SHOWN_AT_MS;

  return (
    <div
      ref={ref}
      className="flex w-full max-w-[640px] flex-wrap items-center gap-4"
    >
      <div
        className={cn(
          CARD,
          "flex min-w-0 flex-[1_1_260px] flex-col gap-3.5 p-5",
        )}
      >
        <span className="text-[15px] font-semibold text-slate-900">
          Invoice Items
        </span>
        <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500">
          Tax settings
        </span>
        <div className="flex flex-col gap-[5px] text-xs text-gray-900">
          <div className="flex items-center justify-between gap-2">
            Rate
            <InPdfSwitch
              label="Print the tax rate on the PDF"
              isOn={isRateShown}
              onToggle={() => {
                setRateOverride(!isRateShown);
              }}
            />
          </div>
          <span className="rounded-md border border-gray-300 bg-white px-2.5 py-[7px] text-[13px] text-slate-400">
            0
          </span>
        </div>
        <div className="h-px bg-gray-200" />
        <div className="flex flex-col gap-[5px] text-xs text-gray-900">
          <div className="flex items-center justify-between gap-2">
            Notes
            <InPdfSwitch
              label="Print the notes on the PDF"
              isOn={isNoteShown}
              onToggle={() => {
                setNoteOverride(!isNoteShown);
              }}
            />
          </div>
          <span
            lang="de"
            className={cn(
              "rounded-md border bg-white px-2.5 py-[7px] text-[13px] transition-[border-color,box-shadow] duration-200 ease-out-strong",
              isNoteShown
                ? "border-slate-900 shadow-[0_0_0_3px_rgba(15,23,42,.12)]"
                : "border-gray-300",
            )}
          >
            {SECTION_19_NOTE}
          </span>
        </div>
      </div>

      {/* the PDF the settings make, a picture to screen readers like every drawing */}
      <div
        aria-hidden="true"
        lang="de"
        className="min-w-0 flex-[1_1_220px] rounded bg-white p-[18px] text-[9px] leading-[1.45] text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]"
      >
        <div className="text-[11px] font-bold">Rechnungsnummer: 1/11-2026</div>
        <div
          className={cn(
            "mt-2.5 grid border border-gray-400 text-[8px] transition-[grid-template-columns] duration-300 ease-out-strong motion-reduce:transition-none",
            isRateShown
              ? "grid-cols-[minmax(0,1fr)_34px_64px]"
              : "grid-cols-[minmax(0,1fr)_0px_64px]",
          )}
        >
          <b className="truncate border-r border-gray-400 px-[5px] py-[3px]">
            Bezeichnung der Ware/Dienstleistung
          </b>
          <RateCell isShown={isRateShown} className="font-bold">
            MwSt.
          </RateCell>
          <b className="px-[5px] py-[3px] text-right">Bruttobetrag</b>
          <span className="border-r border-t border-gray-400 px-[5px] py-[3px]">
            Webdesign
          </span>
          <RateCell isShown={isRateShown} className="border-t">
            0%
          </RateCell>
          <span className="border-t border-gray-400 px-[5px] py-[3px] text-right">
            1.000,00
          </span>
        </div>
        <div className="mt-2.5 text-[10px] font-bold underline">
          Zu zahlen: 1.000,00 EUR
        </div>
        {/* its line is kept while hidden, so the PDF doesn't jump */}
        <div
          className={cn(
            "mt-1.5 transition-[opacity,transform] duration-300 ease-out-strong motion-reduce:transition-none",
            isNoteShown ? "opacity-100" : "translate-y-1.5 opacity-0",
          )}
        >
          {SECTION_19_NOTE}
        </div>
      </div>
    </div>
  );
}

interface GermanLanguageToggleSceneProps {
  /** The German PDF, drawn on the server. */
  german: React.ReactNode;
  /** The same invoice in English. */
  english: React.ReactNode;
}

/**
 * One invoice in German and in English under a language switch that works: the pill
 * slides to the language picked, and that PDF comes forward while the other fades back.
 */
export function GermanLanguageToggleScene({
  german,
  english,
}: GermanLanguageToggleSceneProps) {
  const [isGerman, setIsGerman] = useState(true);

  return (
    <div className="flex w-full max-w-[480px] flex-col items-center gap-4">
      <div
        role="group"
        aria-label="PDF language"
        className="relative inline-grid grid-cols-2 rounded-full bg-white p-1 text-sm shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]"
      >
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-slate-900 transition-transform duration-300 ease-out-strong motion-reduce:transition-none",
            isGerman ? "translate-x-0" : "translate-x-full",
          )}
        />
        <LanguageButton
          isPressed={isGerman}
          onPress={() => {
            setIsGerman(true);
          }}
        >
          Deutsch
        </LanguageButton>
        <LanguageButton
          isPressed={!isGerman}
          onPress={() => {
            setIsGerman(false);
          }}
        >
          English
        </LanguageButton>
      </div>
      <div aria-hidden="true" className="grid w-full grid-cols-2 gap-3">
        <PdfSlot isPicked={isGerman}>{german}</PdfSlot>
        <PdfSlot isPicked={!isGerman}>{english}</PdfSlot>
      </div>
    </div>
  );
}

interface InPdfSwitchProps {
  /** What the switch does, for screen readers, since its visible label is only "In PDF". */
  label: string;
  isOn: boolean;
  onToggle: () => void;
}

/** The app's "In PDF" switch. */
function InPdfSwitch({ label, isOn, onToggle }: InPdfSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={label}
      onClick={onToggle}
      // the hit area reaches past the drawn switch, which is only 16px tall
      className="-my-2 inline-flex items-center gap-1.5 rounded-full py-2 text-slate-600"
    >
      <span
        className={cn(
          "flex h-4 w-7 items-center rounded-full p-0.5 transition-colors duration-200 ease-out-strong",
          isOn ? "bg-slate-900" : "bg-slate-200",
        )}
      >
        <span
          className={cn(
            "size-3 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out-strong motion-reduce:transition-none",
            isOn ? "translate-x-3" : "translate-x-0",
          )}
        />
      </span>
      In PDF
    </button>
  );
}

interface RateCellProps {
  children: React.ReactNode;
  isShown: boolean;
  className?: string;
}

/** A cell of the tax-rate column, which folds to nothing when the PDF leaves it out. */
function RateCell({ children, isShown, className }: RateCellProps) {
  return (
    <span
      className={cn(
        "overflow-hidden whitespace-nowrap border-gray-400 py-[3px] text-center transition-opacity duration-200",
        isShown ? "border-r px-[5px] opacity-100" : "px-0 opacity-0",
        className,
      )}
    >
      {children}
    </span>
  );
}

interface LanguageButtonProps {
  children: React.ReactNode;
  isPressed: boolean;
  onPress: () => void;
}

function LanguageButton({ children, isPressed, onPress }: LanguageButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isPressed}
      onClick={onPress}
      className={cn(
        "relative rounded-full px-4 py-1.5 transition-colors duration-200",
        isPressed ? "font-semibold text-white" : "text-slate-700",
      )}
    >
      {children}
    </button>
  );
}

interface PdfSlotProps {
  children: React.ReactNode;
  isPicked: boolean;
}

/** One of the two PDFs, forward when its language is picked. */
function PdfSlot({ children, isPicked }: PdfSlotProps) {
  return (
    <div
      className={cn(
        "min-w-0 transition-[opacity,transform] duration-300 ease-out-strong motion-reduce:transition-none",
        isPicked ? "opacity-100" : "scale-[0.98] opacity-60",
      )}
    >
      {children}
    </div>
  );
}

const SECTION_19_NOTE = "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.";

/** After the drawing has landed, so the column is seen leaving. */
const RATE_HIDDEN_AT_MS = 900;

const NOTE_SHOWN_AT_MS = 1700;
