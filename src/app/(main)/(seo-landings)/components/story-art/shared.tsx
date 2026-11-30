import { ChevronDown, ChevronUp } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Building blocks for the story landings' drawings of the app, shared by every page's
 * art module. They draw the real app's controls and PDF, never working ones.
 */

/** A white card floating on the grey panel. */
export const CARD =
  "w-full rounded-xl bg-white shadow-[inset_0_0_0_1px_rgba(0,0,0,.08),0_24px_48px_-24px_rgba(0,0,0,.3)]";

/** The ruled lines of a drawn blank sheet: far enough apart to write on. */
export const RULED_LINES_CLASS = "flex flex-col gap-[18px] pt-2";

/** A cell of the drawn PDF's tables, ruled like the default template. */
export const PDF_CELL = "border border-gray-400 px-[5px] py-[3px]";

interface MockSectionTitleProps {
  title: string;
  /** Which way the chevron points: up for an open section, down for a closed one. */
  isOpen: boolean;
}

/** The heading of one of the form's collapsible sections. */
export function MockSectionTitle({ title, isOpen }: MockSectionTitleProps) {
  const Chevron = isOpen ? ChevronUp : ChevronDown;

  return (
    <div className="flex items-center justify-between">
      <span className="text-[15px] font-semibold text-slate-900">{title}</span>
      <span className="flex size-[22px] items-center justify-center rounded-full bg-slate-100">
        <Chevron className="size-3 text-slate-700" strokeWidth={2.4} />
      </span>
    </div>
  );
}

interface MockFieldProps {
  label: string;
  /** Usually text; a node for a value that is being typed, caret and all. */
  value: React.ReactNode;
  /** Draws a dropdown arrow, for the app's selects. */
  isSelect?: boolean;
  /** Draws the focus ring, for the field being typed in. */
  isFocused?: boolean;
}

/** A labelled input, drawn: a span rather than an `<input>`, so nothing can be typed. */
export function MockField({
  label,
  value,
  isSelect,
  isFocused,
}: MockFieldProps) {
  return (
    <div className="flex min-w-0 flex-col gap-[5px] text-xs text-gray-900">
      {label}
      <span
        className={cn(
          "flex min-w-0 justify-between gap-2 overflow-hidden rounded-md border bg-white px-2.5 py-[7px] text-[13px]",
          isFocused
            ? // inside a step's `Reveal`, the ring waits for the drawing to land first
              "delay-[420ms] border-slate-900 shadow-[0_0_0_3px_rgba(15,23,42,.12)] transition-[border-color,box-shadow] duration-200 ease-out-strong group-data-[reveal=pending]/reveal:border-gray-300 group-data-[reveal=pending]/reveal:shadow-none"
            : "border-gray-300",
        )}
      >
        {/* its own box, so a long value ends in an ellipsis instead of being cut off */}
        <span className="min-w-0 truncate">{value}</span>
        {isSelect ? (
          <ChevronDown className="size-3.5 flex-none self-center text-slate-500" />
        ) : null}
      </span>
    </div>
  );
}

interface MockPartyProps {
  /** The block's title on the PDF, e.g. "Seller". */
  heading: string;
  /** Text, or a node for a scene that types it in (`TypedSellerText`). */
  name: React.ReactNode;
  address: React.ReactNode;
  email: React.ReactNode;
  /** The label before the email, e.g. "e-mail" or "E-Mail". */
  emailLabel?: string;
}

/** The seller or buyer block of the drawn default-template PDF. */
export function MockParty({
  heading,
  name,
  address,
  email,
  emailLabel = "e-mail",
}: MockPartyProps) {
  return (
    <div className="min-w-0">
      <div className="border-b border-gray-500 pb-px text-[10.5px] font-bold">
        {heading}
      </div>
      <div className="mt-[5px] text-[9.5px] font-bold">{name}</div>
      <div className="font-semibold">{address}</div>
      <div className="truncate">
        {emailLabel}: <b>{email}</b>
      </div>
    </div>
  );
}
