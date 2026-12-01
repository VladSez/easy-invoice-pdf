import { cn } from "@/lib/utils";

import { MockParty, PDF_CELL } from "./shared";

/** One line item on the drawn PDF, with its amounts already formatted. */
interface EnglishPdfLine {
  name: string;
  qty: string;
  /** Printed under "Unit"; leave out to drop the column. */
  unit?: string;
  price: string;
  /** The line's total with tax, printed under the app's "Pre-tax amount" heading. */
  amount: string;
}

interface EnglishInvoicePdfProps {
  number: string;
  /** The issue date, printed in the invoice's own format. */
  issued: string;
  /** The second date on the right, e.g. "Payment due: …". */
  secondDate: { label: string; value: string };
  seller: { name: string; address: string; email: string };
  buyer: { name: string; address: string; email: string };
  lines: EnglishPdfLine[];
  /** The SUM row's amount. */
  sum: string;
  /** The "To pay" line, currency included. */
  toPay: string;
  /** The total written out, as the PDF prints it. */
  inWords: string;
  /** Index of a line to tint, for the line the step is about. */
  highlightLine?: number;
  /** Tailwind background class for the tinted line. */
  highlightClassName?: string;
  /**
   * Index of a line not added yet, for a scene that adds it. It is left out of its place
   * and drawn invisibly after the SUM row instead, borders and text transparent, so the
   * PDF is already as tall as it will be and the page around it doesn't move when the line
   * arrives. (Hidden in place, its collapsed borders would still show.) Pass the line's
   * final text, so the stand-in wraps as the real line will.
   */
  pendingLine?: number;
  /** Lights the SUM and To pay amounts, while a scene changes them. */
  isTotalLit?: boolean;
  /** Fades each line in as it appears, for a scene that adds lines. */
  doLinesFadeIn?: boolean;
}

/**
 * The default template's PDF in English, drawn. Its labels are the `en` entry of
 * `pdf-translations.ts`; the amounts are the caller's and should be ones the app would
 * compute.
 */
export function EnglishInvoicePdf({
  number,
  issued,
  secondDate,
  seller,
  buyer,
  lines,
  sum,
  toPay,
  inWords,
  highlightLine,
  highlightClassName,
  pendingLine,
  isTotalLit = false,
  doLinesFadeIn = false,
}: EnglishInvoicePdfProps) {
  const totalLit = cn(
    "rounded-sm transition-colors duration-500 ease-out-strong",
    isTotalLit ? "bg-yellow-200" : "bg-yellow-200/0",
  );

  const hasUnit = lines.some((line) => {
    return line.unit !== undefined;
  });

  const headings = [
    "No",
    "Name of goods/service",
    "Qty",
    ...(hasUnit ? ["Unit"] : []),
    "Net price",
    "Pre-tax amount",
  ];

  return (
    <div className="bg-white px-[22px] pb-[30px] pt-[22px] text-[8.5px] leading-[1.45] text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,.12)]">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
        <div className="text-[15px] font-bold">Invoice No. of: {number}</div>
        <div className="ml-auto text-right text-[7.5px]">
          Date of issue: <b>{issued}</b>
          <br />
          {secondDate.label}: <b>{secondDate.value}</b>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-[18px]">
        <MockParty heading="Seller" {...seller} />
        <MockParty heading="Buyer" {...buyer} />
      </div>

      <table className="mt-3.5 w-full border-collapse text-[7.5px]">
        <thead>
          <tr className="text-center font-bold">
            {headings.map((heading) => {
              return (
                <th key={heading} className={PDF_CELL}>
                  {heading}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {lines.map((line, index) => {
            if (index === pendingLine) {
              return null;
            }

            return (
              <tr
                // the index, as a scene types a line's name in and it changes as it goes
                key={index}
                className={cn(
                  index === highlightLine ? highlightClassName : null,
                  // plays as the row mounts, which is when a scene adds it
                  doLinesFadeIn
                    ? "duration-300 animate-in fade-in motion-reduce:animate-none"
                    : null,
                )}
              >
                <td className={PDF_CELL}>{index + 1}.</td>
                <td className={PDF_CELL}>{line.name}</td>
                <td className={cn(PDF_CELL, "text-right")}>{line.qty}</td>
                {hasUnit ? (
                  <td className={cn(PDF_CELL, "text-center")}>{line.unit}</td>
                ) : null}
                <td className={cn(PDF_CELL, "text-right")}>{line.price}</td>
                <td className={cn(PDF_CELL, "text-right")}>{line.amount}</td>
              </tr>
            );
          })}
          <tr>
            <td
              colSpan={headings.length}
              className={cn(PDF_CELL, "text-right")}
            >
              SUM: <b className={totalLit}>{sum}</b>
            </td>
          </tr>
          {pendingLine === undefined ? null : (
            // holds the pending line's height; the row above keeps its border
            <tr
              aria-hidden="true"
              className="text-transparent [&>td]:border-transparent"
            >
              <td className={PDF_CELL}>{pendingLine + 1}.</td>
              <td className={PDF_CELL}>{lines[pendingLine].name}</td>
              <td className={PDF_CELL}>{lines[pendingLine].qty}</td>
              {hasUnit ? (
                <td className={PDF_CELL}>{lines[pendingLine].unit}</td>
              ) : null}
              <td className={PDF_CELL}>{lines[pendingLine].price}</td>
              <td className={PDF_CELL}>{lines[pendingLine].amount}</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="mt-3.5 text-[11px] font-bold underline">
        To pay: <span className={totalLit}>{toPay}</span>
      </div>
      <div className="mt-[3px]">
        Amount in words: <b>{inWords}</b>
      </div>
    </div>
  );
}
