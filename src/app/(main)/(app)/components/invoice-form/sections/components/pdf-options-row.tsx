import { Info } from "lucide-react";
import { useId } from "react";
import { type Control, Controller, useWatch } from "react-hook-form";

import { EditRowsDialog } from "@/app/(main)/(app)/components/invoice-form/sections/components/edit-rows-dialog";
import { PdfLabelMenu } from "@/app/(main)/(app)/components/invoice-form/sections/components/pdf-label-menu";
import {
  type AmountColumn,
  getDefaultVatSummaryColumnLabel,
} from "@/app/(main)/(app)/utils/item-column-labels";
import type { InvoiceData } from "@/app/schema";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CustomTooltip } from "@/components/ui/tooltip";
import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";

/**
 * Which of the default template's invoice-wide parts the PDF prints, the number column and
 * the tax summary table, in one row. Its "Edit" opens a dialog that shows, hides and
 * renames them; most invoices never change them, so the switches wait in there.
 */
export function PdfOptionsRow({ control, taxLabelText }: PdfOptionsRowProps) {
  const [isNumberColumnVisible = true, isSummaryVisible = true] = useWatch({
    control,
    name: ["items.0.invoiceItemNumberIsVisible", "vatTableSummaryIsVisible"],
  });

  const summaryName = `${taxLabelText} summary table`;
  const visibleParts = [
    ...(isNumberColumnVisible ? ["Number column"] : []),
    ...(isSummaryVisible ? [summaryName] : []),
  ];

  return (
    <section
      aria-label="Show in PDF"
      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3.5 py-2.5"
    >
      {/* wraps, as the tax name can be 50 letters without a space */}
      <div className="flex min-w-0 flex-col gap-0.5 [overflow-wrap:anywhere]">
        <h3 className="text-sm font-medium">Show in PDF</h3>
        <p className="text-xs text-slate-500">
          {visibleParts.length > 0
            ? visibleParts.join(", ")
            : `Number column and ${summaryName} are off`}
        </p>
      </div>
      <div className="shrink-0">
        <PdfOptionsDialog control={control} taxLabelText={taxLabelText} />
      </div>
    </section>
  );
}

/**
 * The row's "Edit": the number column's heading and the summary table's headings and
 * total row, each a rename chip under its part's switch. The summary's Net, tax and Gross
 * headings are the items' amount headings, so their chips rename the same fields as item
 * 1's pencils and the two tables can't drift apart; only an empty heading differs, each
 * table printing its own default ("Net" here, "Net amount" over the items).
 */
function PdfOptionsDialog({ control, taxLabelText }: PdfOptionsRowProps) {
  const [isNumberColumnVisible, isSummaryVisible, language] = useWatch({
    control,
    name: [
      "items.0.invoiceItemNumberIsVisible",
      "vatTableSummaryIsVisible",
      "language",
    ],
  });

  return (
    <EditRowsDialog
      title={`Number column and ${taxLabelText} summary table`}
      tooltip={`Rename or hide the number column and ${taxLabelText} summary table`}
      triggerLabel="Edit"
    >
      <PdfOptionsDialogGroup
        control={control}
        name="items.0.invoiceItemNumberIsVisible"
        label="Number column"
        tooltip="Show the number column in the PDF"
        isVisible={isNumberColumnVisible ?? true}
      >
        <PdfOptionsDialogLabel name="Heading">
          <PdfLabelMenu control={control} target="itemNumber" />
        </PdfOptionsDialogLabel>
      </PdfOptionsDialogGroup>
      <PdfOptionsDialogGroup
        control={control}
        name="vatTableSummaryIsVisible"
        label={`${taxLabelText} summary table`}
        tooltip={`Show the ${taxLabelText} summary table in the PDF`}
        isVisible={isSummaryVisible ?? true}
        isLast
        note={
          <span>
            <strong className="font-semibold">Net</strong>,{" "}
            <strong className="font-semibold">{taxLabelText}</strong> and{" "}
            <strong className="font-semibold">Gross</strong> share their names
            with the items’ amount columns, so renaming one here renames it
            there too.
          </span>
        }
      >
        <PdfOptionsDialogLabel name="Rate column">
          <PdfLabelMenu
            control={control}
            target="vatSummaryRate"
            taxLabelText={taxLabelText}
          />
        </PdfOptionsDialogLabel>
        {SUMMARY_AMOUNT_COLUMNS.map((column) => {
          // what an empty heading prints, in the PDF's language ("Netto")
          const defaultLabel = getDefaultVatSummaryColumnLabel({
            invoiceData: { language, taxLabelText },
            column,
          });
          // the form's own name for it, in English like the dialog's other chips
          const uiLabel = getDefaultVatSummaryColumnLabel({
            invoiceData: { language: "en", taxLabelText },
            column,
          });

          return (
            <PdfOptionsDialogLabel key={column} name={`${uiLabel} column`}>
              <PdfLabelMenu
                control={control}
                target={column}
                taxLabelText={taxLabelText}
                uiLabel={uiLabel}
                defaultLabel={defaultLabel}
                testIdPrefix={`vatSummary${column[0].toUpperCase()}${column.slice(1)}`}
              />
            </PdfOptionsDialogLabel>
          );
        })}
        <PdfOptionsDialogLabel name="Total row">
          <PdfLabelMenu control={control} target="vatSummaryTotal" />
        </PdfOptionsDialogLabel>
      </PdfOptionsDialogGroup>
    </EditRowsDialog>
  );
}

/** One part of the PDF in the dialog: its name and switch, then its renamable labels. */
function PdfOptionsDialogGroup({
  control,
  name,
  label,
  tooltip,
  isVisible,
  isLast = false,
  note,
  children,
}: PdfOptionsDialogGroupProps) {
  const id = useId();

  return (
    <li
      className={cn(
        "flex flex-col pb-1.5",
        !isLast && "border-b border-slate-100",
      )}
    >
      <div className="flex min-h-10 items-center justify-between gap-3">
        <Label
          htmlFor={id}
          className="min-w-0 cursor-pointer font-medium [overflow-wrap:anywhere]"
        >
          {label}
        </Label>
        <PdfOptionSwitch
          control={control}
          name={name}
          id={id}
          tooltip={tooltip}
          label={label}
        />
      </div>
      {/* not faded with the labels: it still holds while the part is off, as the
          shared names print in the items table either way */}
      {note ? (
        <p className="mb-1 ms-3 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-[13px] leading-[18px] text-blue-900 [overflow-wrap:anywhere]">
          <Info
            className="mt-px size-4 shrink-0 text-blue-700"
            aria-hidden="true"
          />
          {note}
        </p>
      ) : null}
      {/* the labels stay editable while the part is off, faded like other hidden fields */}
      <div
        className={cn(
          "flex flex-col transition-opacity duration-150",
          !isVisible && "opacity-50",
        )}
      >
        {children}
      </div>
    </li>
  );
}

/** A renamable label of one part, named in the form's words beside its chip. */
function PdfOptionsDialogLabel({ name, children }: PdfOptionsDialogLabelProps) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-3 ps-3">
      {/* wraps, so a long tax name ("VAT column" with a 50-letter tax label) can't
          push the chip out of the dialog */}
      <span className="min-w-0 flex-1 text-xs text-slate-500 [overflow-wrap:anywhere]">
        {name}
      </span>
      {/* capped, so a long renamed label can't squeeze "Rate column" into "colum-n" */}
      <span className="min-w-0 max-w-[65%]">{children}</span>
    </div>
  );
}

/**
 * A part's switch with "In PDF" beside it, like the totals rows' switches, and a tooltip
 * saying what it shows, which opens over either. Every toggle is tracked.
 */
function PdfOptionSwitch({
  control,
  name,
  id,
  label,
  tooltip,
}: PdfOptionSwitchProps) {
  const descriptionId = useId();

  return (
    <CustomTooltip
      trigger={
        <div className="inline-flex shrink-0 items-center gap-1.5">
          <Controller
            name={name}
            control={control}
            render={({ field: { value, onChange, ...field } }) => {
              return (
                <Switch
                  {...field}
                  id={id}
                  // named by its part alone, not "… In PDF" as both labels would make it
                  aria-label={label}
                  aria-describedby={descriptionId}
                  className="shrink-0"
                  checked={value}
                  onCheckedChange={(checked) => {
                    onChange(checked);
                    trackEvent({
                      event: PDF_OPTION_TOGGLE_EVENT[name],
                      data: { is_visible: checked },
                    });
                  }}
                  size="sm"
                />
              );
            }}
          />
          <Label
            htmlFor={id}
            className="cursor-pointer whitespace-nowrap text-xs font-normal text-slate-600"
          >
            In PDF
          </Label>
          {/* the tooltip describes the wrapper, which can't take focus, so the switch
              points at this copy of its text instead */}
          <span id={descriptionId} className="sr-only">
            {tooltip}
          </span>
        </div>
      }
      content={tooltip}
    />
  );
}

/** The event each invoice-wide switch reports a flip under. */
const PDF_OPTION_TOGGLE_EVENT = {
  "items.0.invoiceItemNumberIsVisible": "item_number_column_toggle",
  vatTableSummaryIsVisible: "vat_summary_table_toggle",
} as const satisfies Record<PdfOptionField, string>;

/** The summary's amount columns, in its order. */
const SUMMARY_AMOUNT_COLUMNS = [
  "net",
  "vat",
  "gross",
] as const satisfies readonly AmountColumn[];

/** The invoice-wide switches the dialog holds. */
type PdfOptionField =
  | "items.0.invoiceItemNumberIsVisible"
  | "vatTableSummaryIsVisible";

interface PdfOptionsRowProps {
  control: Control<InvoiceData>;
  taxLabelText: string;
}

interface PdfOptionsDialogGroupProps {
  control: Control<InvoiceData>;
  /** The switch that leaves the part out of the PDF. */
  name: PdfOptionField;
  /** The part's name, which also toggles its switch. */
  label: string;
  /** Says what the part's switch shows, on hover or focus. */
  tooltip: string;
  /** Whether the part prints, which fades its labels while it doesn't. */
  isVisible: boolean;
  /** Drops the divider under the last group. */
  isLast?: boolean;
  /** A note under the switch, on what renaming the part's labels also changes. */
  note?: React.ReactNode;
  /** The part's renamable labels, each a `PdfOptionsDialogLabel`. */
  children: React.ReactNode;
}

interface PdfOptionsDialogLabelProps {
  /** What the label is, in the form's words ("Heading", "Total row"). */
  name: string;
  /** Its rename chip. */
  children: React.ReactNode;
}

interface PdfOptionSwitchProps {
  control: Control<InvoiceData>;
  name: PdfOptionField;
  /** Ties the switch to the visible labels that toggle it. */
  id: string;
  /** The part's name, which names the switch. */
  label: string;
  /** Says what the switch shows, on hover or focus. */
  tooltip: string;
}
