"use client";

import { CircleAlert, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";

import { usePrefersReducedMotion } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

import { EnglishInvoicePdf } from "../english-invoice-pdf";
import {
  CARD,
  MockField,
  MockSectionTitle,
  PDF_CELL,
  RULED_LINES_CLASS,
} from "../shared";
import { typingDurationMs, typingFrame } from "./scene-timing";
import { useSceneClock } from "./use-scene-clock";

/**
 * The scenes of `/invoice-template-pdf`. Each acts out its step on its own while it is
 * on screen and loops; the ones with controls stop their loop as soon as a reader uses
 * one, so the scene never fights them. Reduced Motion gets each scene's finished state,
 * and the controls still work.
 */

interface TemplateHeroSceneProps {
  /** The PDF's fixed parts: number, dates and both parties. */
  pdf: Pick<
    React.ComponentProps<typeof EnglishInvoicePdf>,
    "number" | "issued" | "secondDate" | "seller" | "buyer"
  >;
  /** The two items, as they read once typed. */
  items: readonly [HeroItem, HeroItem];
  /** The tax rate both items carry, in percent. */
  taxRate: number;
  currency: string;
  /** The amount in words for every total the scene passes through, keyed by cents. */
  wordsByCents: Record<number, string>;
}

/**
 * The template hero: the first item's net price is typed a digit at a time and every
 * total follows each keystroke, as in the app; then Add invoice item is pressed, the
 * second item is typed in, and the sum, To pay and the amount in words move again.
 *
 * The second row is in the PDF from the start, unseen, so the page never grows when it
 * arrives (the hero is not a fixed height on a phone).
 */
export function TemplateHeroScene({
  pdf,
  items,
  taxRate,
  currency,
  wordsByCents,
}: TemplateHeroSceneProps) {
  const [isHovered, setIsHovered] = useState(false);

  const { ref, elapsedMs } = useSceneClock({
    durationMs: HERO.loopMs,
    isLooping: true,
    isHeld: isHovered,
  });

  // the price follows the name, however long the name took to type
  const secondPriceAtMs =
    HERO.secondNameAtMs +
    typingDurationMs({ text: items[1].name, msPerChar: HERO.msPerChar }) +
    HERO.nameToPriceMs;

  const firstPrice = heroField({
    text: items[0].priceDigits,
    startMs: HERO.firstPriceAtMs,
    msPerChar: HERO.msPerDigit,
    elapsedMs,
  });

  const secondName = heroField({
    text: items[1].name,
    startMs: HERO.secondNameAtMs,
    msPerChar: HERO.msPerChar,
    elapsedMs,
  });

  const secondPrice = heroField({
    text: items[1].priceDigits,
    startMs: secondPriceAtMs,
    msPerChar: HERO.msPerDigit,
    elapsedMs,
  });

  const isSecondAdded = elapsedMs >= HERO.addedAtMs;

  const isAddPressed =
    elapsedMs >= HERO.addedAtMs - PRESS_MS && elapsedMs < HERO.addedAtMs;

  const nets = [Number(firstPrice.text) || 0, Number(secondPrice.text) || 0];

  const grosses = nets.map((net) => {
    return net * (1 + taxRate / 100);
  });

  const total = grosses[0] + grosses[1];

  const isTotalChanging = firstPrice.isActive || secondPrice.isActive;

  return (
    <div
      ref={ref}
      className="mt-4 grid gap-3.5 md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]"
      onPointerEnter={() => {
        setIsHovered(true);
      }}
      onPointerLeave={() => {
        setIsHovered(false);
      }}
    >
      <div className="hidden flex-col gap-2.5 rounded-lg border border-gray-200 p-4 md:flex">
        <MockSectionTitle title="Invoice Items" isOpen />
        <MockField label="Name of goods/service" value={items[0].name} />
        <PriceRow price={firstPrice} taxRate={taxRate} />
        <div
          className={cn(
            "flex flex-col gap-2.5 transition-[opacity,transform] duration-300 ease-out-strong",
            isSecondAdded ? "opacity-100" : "-translate-y-1.5 opacity-0",
          )}
        >
          <div className="h-px bg-gray-200" />
          <MockField
            label="Name of goods/service"
            isFocused={secondName.isActive}
            value={<Typed field={secondName} />}
          />
          <PriceRow price={secondPrice} taxRate={taxRate} />
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1 self-start rounded-md border border-dashed border-slate-400 px-2.5 py-1.5 text-xs font-medium text-slate-900 transition-[transform,background-color] duration-150 ease-out-strong",
            isAddPressed ? "scale-95 bg-slate-100" : null,
          )}
        >
          <Plus className="size-3" strokeWidth={2.4} />
          Add invoice item
        </span>
        <div className="flex justify-between rounded-md bg-emerald-50 px-2.5 py-2 text-xs text-emerald-800 shadow-[inset_0_0_0_1px_rgba(16,185,129,.3)]">
          <span>Total, calculated</span>
          <b
            className={cn(
              "rounded-sm text-emerald-950 transition-colors duration-500 ease-out-strong",
              isTotalChanging ? "bg-yellow-200" : "bg-yellow-200/0",
            )}
          >
            {formatMoney(total)} {currency}
          </b>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg bg-slate-100 px-3.5 pt-3.5">
        <EnglishInvoicePdf
          {...pdf}
          lines={[
            {
              name: items[0].name,
              qty: "1",
              price: formatMoney(nets[0]),
              amount: formatMoney(grosses[0]),
            },
            isSecondAdded
              ? {
                  // a space while empty, so the row keeps its height
                  name: secondName.text || NBSP,
                  qty: "1",
                  price: formatMoney(nets[1]),
                  amount: formatMoney(grosses[1]),
                }
              : {
                  // the finished line, for the invisible stand-in that holds its height
                  name: items[1].name,
                  qty: "1",
                  price: formatMoney(Number(items[1].priceDigits)),
                  amount: formatMoney(
                    Number(items[1].priceDigits) * (1 + taxRate / 100),
                  ),
                },
          ]}
          pendingLine={isSecondAdded ? undefined : 1}
          sum={formatMoney(total)}
          toPay={`${formatMoney(total)} ${currency}`}
          inWords={wordsByCents[Math.round(total * 100)] ?? ""}
          isTotalLit={isTotalChanging}
          doLinesFadeIn
        />
      </div>
    </div>
  );
}

interface TemplateFormSceneProps {
  /** The items the form can hold, in the order they are added. */
  items: readonly { name: string; docName: string; price: number }[];
  /** The total typed by hand into the Word file, which never changes. */
  docTotal: string;
}

/**
 * The form beside a Word file. Rows are added to both; the form's total keeps up, while
 * the Word file's hand-typed one stays put, turns red and is struck out.
 *
 * It adds the rows itself and starts over, on a loop. Add invoice item really adds one,
 * and stops the loop. Every row is laid out from the start and only shown when added, so
 * the cards never change height.
 */
export function TemplateFormScene({ items, docTotal }: TemplateFormSceneProps) {
  const [pickedCount, setPickedCount] = useState<number | null>(null);

  const { ref, elapsedMs } = useSceneClock({
    durationMs: FORM.loopMs,
    isLooping: true,
    isHeld: pickedCount !== null,
  });

  const touredCount =
    1 +
    FORM.addAtMs.filter((atMs) => {
      return elapsedMs >= atMs;
    }).length;

  const count = Math.min(items.length, pickedCount ?? touredCount);

  const isStale = count > 1;

  const isFull = count >= items.length;

  const total = items.slice(0, count).reduce((sum, item) => {
    return sum + item.price;
  }, 0);

  return (
    <div
      ref={ref}
      className="grid w-full max-w-[520px] gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-center"
    >
      <div
        aria-hidden="true"
        className="rounded-xl bg-white p-4 text-xs text-neutral-600 opacity-85 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]"
      >
        <div className="flex items-center justify-between font-semibold text-neutral-900">
          invoice-template.docx
          <CircleAlert
            className={cn(
              "size-3.5 text-rose-600 transition-opacity duration-200",
              isStale ? "opacity-100" : "opacity-0",
            )}
            strokeWidth={2.4}
          />
        </div>
        <div className="mt-2.5 rounded-md border border-dashed border-neutral-300 p-2 font-mono text-[11px] leading-relaxed">
          {items.map((item, index) => {
            return (
              <div key={item.name} className={rowVisibility(index < count)}>
                {item.docName} {formatMoney(item.price)}
              </div>
            );
          })}
          <span
            className={cn(
              "rounded-sm transition-colors duration-300 ease-out-strong",
              isStale
                ? "bg-rose-100 text-rose-700 line-through"
                : "bg-rose-100/0",
            )}
          >
            Total ........ {docTotal}
          </span>
        </div>
        <div
          className={cn(
            "mt-2 text-[11px] transition-colors duration-300",
            isStale ? "text-rose-700" : null,
          )}
        >
          {isStale ? "Total typed by hand, now wrong" : "Total typed by hand"}
        </div>
      </div>

      <div className={cn(CARD, "flex flex-col gap-2.5 p-4")}>
        <span className="text-sm font-semibold text-slate-900">
          Invoice Items
        </span>
        {items.map((item, index) => {
          const isAdded = index < count;

          return (
            <div
              key={item.name}
              aria-hidden={!isAdded}
              className={cn(
                "flex justify-between gap-3 rounded-md border border-gray-200 px-2.5 py-[7px] text-xs",
                rowVisibility(isAdded),
              )}
            >
              <span className="truncate">{item.name}</span>
              <span>{formatMoney(item.price)}</span>
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setPickedCount(isFull ? 1 : count + 1);
          }}
          className="inline-flex items-center gap-1 self-start rounded-md border border-dashed border-slate-400 px-2.5 py-1.5 text-xs font-medium text-slate-900 transition-[background-color,transform] duration-150 hover:bg-slate-50 active:scale-[0.97]"
        >
          {isFull ? (
            "Start over"
          ) : (
            <>
              <Plus className="size-3" strokeWidth={2.4} aria-hidden="true" />
              Add invoice item
            </>
          )}
        </button>
        <div className="flex justify-between rounded-md bg-emerald-50 px-2.5 py-2 text-xs">
          <span className="text-emerald-800">Net total</span>
          <b className="text-emerald-950">{formatMoney(total)}</b>
        </div>
      </div>
    </div>
  );
}

interface TemplateTotalsSceneProps {
  net: number;
  currency: string;
  rates: readonly number[];
  labels: readonly string[];
  /** The amount in words at each rate, from the PDF's own formatter. */
  wordsByRate: Record<number, string>;
}

/**
 * The tax summary with the two settings it depends on as chips: the rate, and what the
 * tax is called. The scene tours a few combinations on its own; each one counts the
 * amounts to their new value and rewrites the total in words. A chip pressed by the
 * reader stops the tour.
 */
export function TemplateTotalsScene({
  net,
  currency,
  rates,
  labels,
  wordsByRate,
}: TemplateTotalsSceneProps) {
  const [picked, setPicked] = useState<TaxSetting | null>(null);

  const { ref, elapsedMs } = useSceneClock({
    durationMs: TOTALS_TOUR.length * TOTALS_STEP_MS,
    isLooping: true,
    isHeld: picked !== null,
  });

  const toured = TOTALS_TOUR[Math.floor(elapsedMs / TOTALS_STEP_MS)] ?? {
    rate: rates.at(-1) ?? 0,
    label: labels[0],
  };

  const { rate, label } = picked ?? toured;

  const tax = useTweenedNumber((net * rate) / 100);

  const isChanging = Math.abs(tax - (net * rate) / 100) > 0.005;

  const lit = cn(
    "transition-colors duration-500 ease-out-strong",
    isChanging ? "bg-yellow-200" : "bg-yellow-200/0",
  );

  return (
    <div ref={ref} className="flex w-full max-w-[460px] flex-col gap-3">
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <ChipGroup
          label="Tax rate"
          options={rates.map((option) => {
            return { value: option, text: `${option}%` };
          })}
          selected={rate}
          onSelect={(value) => {
            setPicked({ rate: value, label });
          }}
        />
        <ChipGroup
          label="Tax label"
          options={labels.map((option) => {
            return { value: option, text: option };
          })}
          selected={label}
          onSelect={(value) => {
            setPicked({ rate, label: value });
          }}
        />
      </div>

      <div
        aria-hidden="true"
        className="rounded bg-white p-5 text-[10px] leading-normal text-neutral-900 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]"
      >
        <table className="w-full border-collapse text-[9.5px]">
          <thead>
            <tr className="text-center font-bold">
              {[`${label} rate`, "Net", label, "Pre-tax amount"].map(
                (heading, index) => {
                  return (
                    // by position: the headings' text changes with the label
                    <th key={index} className={PDF_CELL}>
                      {heading}
                    </th>
                  );
                },
              )}
            </tr>
          </thead>
          <tbody>
            {[`${rate}%`, "Total"].map((first, index) => {
              return (
                <tr key={index} className={index === 0 ? "bg-stone-100" : ""}>
                  <td
                    className={cn(
                      PDF_CELL,
                      index === 0 ? "text-center" : "font-bold",
                    )}
                  >
                    {first}
                  </td>
                  <td className={cn(PDF_CELL, "text-right")}>
                    {formatMoney(net)}
                  </td>
                  <td className={cn(PDF_CELL, "text-right", lit)}>
                    {formatMoney(tax)}
                  </td>
                  <td className={cn(PDF_CELL, "text-right", lit)}>
                    {formatMoney(net + tax)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="mt-3 text-[13px] font-bold underline">
          To pay: <span className={lit}>{formatMoney(net + tax)}</span>{" "}
          {currency}
        </div>
        <div className="mt-0.5">
          Amount in words: <b>{wordsByRate[rate]}</b>
        </div>
      </div>
    </div>
  );
}

interface TemplateFormatSceneProps {
  /** The parts of an invoice, as switches, each naming the region of the drawn PDF it fills. */
  parts: readonly { key: InvoicePartKey; label: string }[];
}

/**
 * Every part of an invoice PDF, as switches beside a small PDF. The scene walks the
 * parts on a loop, lighting where each one prints. Hovering a part lights it too, and
 * switching one off folds its region away so the page closes up: hide a field and the PDF
 * has no empty rows. Either stops the walk.
 */
export function TemplateFormatScene({ parts }: TemplateFormatSceneProps) {
  const [hidden, setHidden] = useState<ReadonlySet<InvoicePartKey>>(new Set());

  const [hovered, setHovered] = useState<InvoicePartKey | null>(null);

  const [isTouched, setIsTouched] = useState(false);

  const { ref, elapsedMs, isReducedMotion } = useSceneClock({
    durationMs: parts.length * FORMAT_STEP_MS,
    isLooping: true,
    isHeld: isTouched,
  });

  const toured =
    isTouched || isReducedMotion
      ? null
      : parts[Math.floor(elapsedMs / FORMAT_STEP_MS)]?.key;

  const lit = hovered ?? toured ?? null;

  function region(key: InvoicePartKey) {
    const isHidden = hidden.has(key);

    return cn(
      "-mx-1.5 grid rounded px-1.5 transition-[grid-template-rows,opacity,background-color,box-shadow] duration-300 ease-out-strong motion-reduce:transition-none",
      isHidden ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]",
      lit === key && !isHidden
        ? "bg-sky-500/15 shadow-[inset_0_0_0_1px_rgba(14,165,233,.5)]"
        : null,
    );
  }

  return (
    <div
      ref={ref}
      className="grid w-full max-w-[560px] items-center gap-5 sm:grid-cols-[minmax(0,1fr)_200px]"
    >
      <div
        role="group"
        aria-label="Parts of the invoice"
        className="flex flex-wrap justify-center gap-2 sm:justify-start"
      >
        {parts.map((part) => {
          const isOn = !hidden.has(part.key);

          return (
            <button
              key={part.key}
              type="button"
              aria-pressed={isOn}
              onClick={() => {
                setIsTouched(true);

                setHidden((previous) => {
                  const next = new Set(previous);

                  if (isOn) {
                    next.add(part.key);
                  } else {
                    next.delete(part.key);
                  }

                  return next;
                });
              }}
              onPointerEnter={() => {
                setIsTouched(true);

                setHovered(part.key);
              }}
              onPointerLeave={() => {
                setHovered(null);
              }}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm transition-[background-color,color,box-shadow] duration-150",
                isOn
                  ? "bg-white text-neutral-900"
                  : "bg-transparent text-neutral-400 line-through",
                lit === part.key && isOn
                  ? "shadow-[inset_0_0_0_1.5px_#0ea5e9]"
                  : "shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full transition-colors",
                  isOn ? "bg-sky-500" : "bg-neutral-300",
                )}
              />
              {part.label}
            </button>
          );
        })}
      </div>

      <div
        aria-hidden="true"
        className="flex flex-col rounded-sm bg-white p-4 text-[7.5px] leading-snug text-neutral-600 shadow-[0_24px_48px_-24px_rgba(0,0,0,.3),0_1px_3px_rgba(0,0,0,.1)]"
      >
        <div className="flex items-start justify-between gap-2">
          <div className={region("number")}>
            <div className="overflow-hidden">
              <b className="text-[10px] text-neutral-900">
                Invoice No. of: 1/11-2026
              </b>
            </div>
          </div>
          <div className={region("logo")}>
            <div className="overflow-hidden">
              <span className="block h-5 w-8 rounded bg-neutral-200" />
            </div>
          </div>
        </div>
        <div className={region("dates")}>
          <div className="overflow-hidden pt-1">
            Issued 2026-11-25 · Due 2026-12-09
          </div>
        </div>
        <div className={region("parties")}>
          <div className="grid grid-cols-2 gap-2 overflow-hidden pt-2">
            {["Seller", "Buyer"].map((heading) => {
              return (
                <div key={heading}>
                  <b className="block border-b border-neutral-400 text-neutral-900">
                    {heading}
                  </b>
                  <span className="mt-1 block h-1 w-4/5 bg-neutral-200" />
                  <span className="mt-0.5 block h-1 w-3/5 bg-neutral-200" />
                </div>
              );
            })}
          </div>
        </div>
        <div className={region("taxNumbers")}>
          <div className="grid grid-cols-2 gap-2 overflow-hidden pt-1">
            <span>VAT no: GB123…</span>
            <span>VAT no: GB987…</span>
          </div>
        </div>
        <div className={region("lines")}>
          <div className="overflow-hidden pt-2">
            <div className="border border-neutral-400">
              {[
                ["Item", "Qty", "Price"],
                ["Brand identity", "1", "1,800"],
                ["Cards", "1", "250"],
              ].map((row, index) => {
                return (
                  <div
                    key={row[0]}
                    className={cn(
                      "grid grid-cols-[1fr_22px_32px]",
                      index === 0
                        ? "font-bold text-neutral-900"
                        : "border-t border-neutral-400",
                    )}
                  >
                    {row.map((cell) => {
                      return (
                        <span key={cell} className="px-1 py-px">
                          {cell}
                        </span>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className={region("taxSummary")}>
          <div className="overflow-hidden pt-1.5">
            <div className="ml-auto grid w-3/5 grid-cols-3 border border-neutral-400">
              <span className="px-1 py-px">20%</span>
              <span className="px-1 py-px">410.00</span>
              <span className="px-1 py-px">2,460.00</span>
            </div>
          </div>
        </div>
        <div className={region("toPay")}>
          <div className="overflow-hidden pt-1.5">
            <b className="text-[9px] text-neutral-900 underline">
              To pay: 2,460.00 GBP
            </b>
            <div>Paid: 0.00 · Left to pay: 2,460.00</div>
          </div>
        </div>
        <div className={region("bank")}>
          <div className="overflow-hidden pt-1.5">
            Bank: GB00 XXXX 0000 0000 0000 00
          </div>
        </div>
        <div className={region("notes")}>
          <div className="overflow-hidden pt-1 italic">
            Thank you for your business.
          </div>
        </div>
      </div>
    </div>
  );
}

interface HandwrittenLinesProps {
  /** One entry per ruled line: what is written on it, or nothing. */
  lines: readonly (string | null)[];
}

/**
 * The blank PDF's ruled lines, filled in by hand once they come into view: each line's
 * writing wipes in from the left, one after another, as a pen would. It plays once and
 * stays written; Reduced Motion shows it written.
 */
export function HandwrittenLines({ lines }: HandwrittenLinesProps) {
  const { ref, inView } = useInView({ threshold: 0.4, triggerOnce: true });

  const isReducedMotion = usePrefersReducedMotion();

  const isWritten = inView || Boolean(isReducedMotion);

  return (
    <div ref={ref} aria-hidden="true" className={RULED_LINES_CLASS}>
      {lines.map((text, index) => {
        return (
          // the lines never reorder, and most are blank
          <span key={index} className="relative h-px bg-neutral-300">
            {text ? (
              <span
                className={cn(
                  "absolute bottom-0.5 left-0.5 whitespace-nowrap text-[13px] leading-none text-blue-900 motion-reduce:transition-none",
                  isWritten
                    ? "[clip-path:inset(0_0_0_0)]"
                    : "[clip-path:inset(0_100%_0_0)]",
                )}
                style={{
                  fontFamily: HANDWRITING,
                  transition: isWritten
                    ? `clip-path ${INK_MS}ms cubic-bezier(.45,.05,.55,.95) ${index * INK_GAP_MS}ms`
                    : undefined,
                }}
              >
                {text}
              </span>
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

interface PriceRowProps {
  price: HeroField;
  taxRate: number;
}

/** An item's Qty, Net price and VAT fields, with the price being typed. */
function PriceRow({ price, taxRate }: PriceRowProps) {
  return (
    <div className="grid grid-cols-3 gap-2.5">
      <MockField label="Qty" value="1" />
      <MockField
        label="Net price"
        value={<Typed field={price} />}
        isFocused={price.isActive}
      />
      <MockField label="VAT" value={String(taxRate)} />
    </div>
  );
}

/**
 * Text being typed, with a caret while the field has focus: solid while keys go in, as
 * an editor holds it, and blinking in the pauses around them.
 */
function Typed({ field }: { field: HeroField }) {
  return (
    <>
      {field.text || NBSP}
      {field.isActive ? (
        <span
          className={cn(
            "ml-px text-slate-900",
            field.isKeying ? null : "animate-caret-blink",
          )}
        >
          |
        </span>
      ) : null}
    </>
  );
}

interface ChipGroupProps<Value extends string | number> {
  label: string;
  options: readonly { value: Value; text: string }[];
  selected: Value;
  onSelect: (value: Value) => void;
}

function ChipGroup<Value extends string | number>({
  label,
  options,
  selected,
  onSelect,
}: ChipGroupProps<Value>) {
  return (
    <div className="flex flex-col gap-1.5 text-xs text-stone-600">
      {label}
      <div
        role="group"
        aria-label={label}
        className="inline-flex gap-1 rounded-full bg-white p-1 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]"
      >
        {options.map((option) => {
          const isSelected = option.value === selected;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                onSelect(option.value);
              }}
              className={cn(
                "h-8 rounded-full px-3 text-[13px] transition-colors duration-150",
                isSelected
                  ? "bg-neutral-900 font-semibold text-white"
                  : "text-stone-700 hover:bg-stone-100",
              )}
            >
              {option.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Counts to `value` over a short ease-out when it changes; at once with Reduced Motion. */
function useTweenedNumber(value: number) {
  const isReducedMotion = usePrefersReducedMotion();

  const [shown, setShown] = useState(value);

  const fromRef = useRef(value);

  useEffect(() => {
    if (isReducedMotion) {
      fromRef.current = value;

      return;
    }

    const from = fromRef.current;

    const startedAt = performance.now();

    let frame = 0;

    function step(now: number) {
      const progress = Math.min(1, (now - startedAt) / COUNT_MS);

      const eased = 1 - (1 - progress) ** 3;

      const current = from + (value - from) * eased;

      fromRef.current = current;

      setShown(current);

      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    }

    frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [value, isReducedMotion]);

  // Reduced Motion skips the count and shows the figure itself
  return isReducedMotion ? value : shown;
}

interface HeroFieldArgs {
  text: string;
  startMs: number;
  msPerChar: number;
  elapsedMs: number;
}

/** One hero field at `elapsedMs`: its text, and its focus a little before and after typing. */
function heroField({
  text,
  startMs,
  msPerChar,
  elapsedMs,
}: HeroFieldArgs): HeroField {
  const frame = typingFrame({ text, startMs, msPerChar, elapsedMs });

  const endMs = startMs + typingDurationMs({ text, msPerChar });

  return {
    text: frame.text,
    isKeying: frame.isKeying,
    isActive:
      elapsedMs >= startMs - FOCUS_LEAD_MS &&
      elapsedMs < endMs + FOCUS_TRAIL_MS,
  };
}

/** A row added later: laid out from the start, shown when it arrives. */
function rowVisibility(isShown: boolean) {
  return cn(
    "transition-[opacity,transform] duration-300 ease-out-strong",
    isShown ? "opacity-100" : "invisible -translate-y-1.5 opacity-0",
  );
}

/** An amount as the default template prints it in English. */
function formatMoney(amount: number) {
  return MONEY.format(amount);
}

/** One hero item: its name, and its net price as the digits typed into the field. */
interface HeroItem {
  name: string;
  priceDigits: string;
}

interface HeroField {
  /** What the field shows so far, a slipped key included. */
  text: string;
  /** Whether keys are going in, which holds the caret solid. */
  isKeying: boolean;
  /** Whether the field has focus. */
  isActive: boolean;
}

interface TaxSetting {
  rate: number;
  label: string;
}

type InvoicePartKey =
  | "parties"
  | "taxNumbers"
  | "number"
  | "dates"
  | "lines"
  | "taxSummary"
  | "toPay"
  | "bank"
  | "notes"
  | "logo";

const MONEY = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const NBSP = String.fromCodePoint(0x00_a0);

/** The hero's script: a price typed, a row added, a second item typed, then a rest. */
const HERO = {
  loopMs: 10_000,
  firstPriceAtMs: 300,
  addedAtMs: 2100,
  secondNameAtMs: 2500,
  /** From the name's last key to the price's first, as the next field is tabbed to. */
  nameToPriceMs: 300,
  msPerDigit: 140,
  msPerChar: 45,
} as const;

/** How long the Add invoice item press shows before the row lands. */
const PRESS_MS = 180;

/** The form scene adds a row at each of these times, then rests and starts over. */
const FORM = { loopMs: 6400, addAtMs: [1200, 2800] } as const;

/** The combinations the totals scene tours, one every `TOTALS_STEP_MS`. */
const TOTALS_TOUR: readonly TaxSetting[] = [
  { rate: 20, label: "VAT" },
  { rate: 5, label: "VAT" },
  { rate: 0, label: "VAT" },
  { rate: 20, label: "GST" },
  { rate: 20, label: "Sales Tax" },
];

const TOTALS_STEP_MS = 2000;

/** How long the format scene lights each part on its walk. */
const FORMAT_STEP_MS = 900;

const COUNT_MS = 360;

const FOCUS_LEAD_MS = 150;

const FOCUS_TRAIL_MS = 250;

/**
 * A handwriting face each platform already has (macOS, Windows, iOS), with the generic
 * cursive as the last resort, so the pen costs no font download.
 */
const HANDWRITING =
  '"Bradley Hand", "Segoe Print", "Chalkboard SE", "Comic Neue", cursive';

/** One line of handwriting, and the pause before the next starts. */
const INK_MS = 600;

const INK_GAP_MS = 520;
