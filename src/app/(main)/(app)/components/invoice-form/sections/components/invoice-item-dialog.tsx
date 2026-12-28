import { useEffect, useId, useRef, useState } from "react";
import {
  type Control,
  type UseFormSetValue,
  useForm,
  useWatch,
} from "react-hook-form";

import { InvoiceItemFields } from "@/app/(main)/(app)/components/invoice-form/sections/components/invoice-item-fields";
import { calculateItemTotals } from "@/app/(main)/(app)/components/invoice-form/utils/calculate-item-totals";
import {
  getColumnsBeingNamed,
  getItemDraftIssues,
  hasItemDraftChanged,
} from "@/app/(main)/(app)/components/invoice-form/utils/invoice-item-draft";
import {
  type InvoiceData,
  type SupportedNumberFormatLocale,
  invoiceItemSchema,
  invoiceSchema,
} from "@/app/schema";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useIsPhoneWidth } from "@/hooks/use-media-query";
import { useRestorePageScroll } from "@/hooks/use-restore-page-scroll";
import { zodResolverForOutput } from "@/lib/zod-resolver-for-output";

import { ConfirmDiscardDialog } from "./confirm-discard-dialog";

/**
 * Adds or edits one invoice item. The fields work on a draft of the whole invoice, as an
 * item's custom columns, and item 1's column names and switches, belong to every item:
 * Save hands the draft back and Cancel drops all of it.
 *
 * Give it a new `key` each time it opens, so every opening starts from a fresh draft.
 */
export function InvoiceItemDialog({
  isOpen,
  initialDraft,
  unsavedDraft,
  index,
  isNew,
  copiedFrom,
  numberFormatLocale,
  onDraftChange,
  onSave,
  onClose,
  onCloseAutoFocus,
}: InvoiceItemDialogProps) {
  const form = useForm<InvoiceData>({
    resolver: zodResolverForOutput(invoiceSchema),
    defaultValues: unsavedDraft ?? initialDraft,
    mode: "onChange",
  });
  const {
    control,
    getValues,
    setValue,
    clearErrors,
    trigger,
    subscribe,
    formState: { errors },
  } = form;

  const [isConfirmDiscardOpen, setIsConfirmDiscardOpen] = useState(false);
  // a layout switch rebuilds the cards too, and the name typed last may still need fixing
  const [columnsToName] = useState(() => {
    return unsavedDraft
      ? getColumnsBeingNamed({ initialDraft, draft: unsavedDraft })
      : [];
  });
  const isPhone = useIsPhoneWidth() ?? false;
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [failedSaveCount, setFailedSaveCount] = useState(0);

  useRestorePageScroll(isOpen);

  const taxLabelText = useWatch({ control, name: "taxLabelText" }) || "VAT";

  // an item opened to fix its errors shows them at once, not after the first keystroke
  useEffect(() => {
    if (!isNew) {
      void trigger(`items.${index}`);
    }
  }, [isNew, index, trigger]);

  // focusing the field leaves its error under the footer when the field was already in
  // view, so scroll to the error too. An effect, as the error may only render after Save
  useEffect(() => {
    if (failedSaveCount === 0) return;

    formRef.current
      ?.querySelector("[data-error-message]")
      ?.scrollIntoView({ block: "nearest" });
  }, [failedSaveCount]);

  useEffect(() => {
    return subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        onDraftChange(values);
      },
    });
  }, [subscribe, onDraftChange]);

  let title = `Edit item ${index + 1}`;

  if (isNew) {
    title =
      copiedFrom === null ? "New item" : `Duplicate item ${copiedFrom + 1}`;
  }

  const requestClose = () => {
    // already closing: the buttons can still be pressed while it fades out
    if (!isOpen) return;

    if (hasItemDraftChanged({ initialDraft, draft: getValues() })) {
      setIsConfirmDiscardOpen(true);

      return;
    }

    onClose();
  };

  const save = async () => {
    // already closing: a second press would add the item again
    if (!isOpen) return;

    const draft = getValues();

    if (getItemDraftIssues({ initialDraft, draft, index }).length > 0) {
      // shows every error and moves to the first
      await trigger(undefined, { shouldFocus: true });
      setFailedSaveCount((count) => {
        return count + 1;
      });

      return;
    }

    onSave(draft);
  };

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
      >
        <DialogContent
          // `dvh` is missing before Safari 15.4; without the `vh` fallback the dialog would
          // have no height limit there, pushing Save off screen.
          // on phones pinned near the top rather than centered, so the keyboard doesn't
          // make iOS scroll the page under the dialog, as in the rename dialogs
          className="flex max-h-[calc(100vh-2rem)] flex-col gap-0 overflow-hidden p-0 focus:outline-none supports-[height:100dvh]:max-h-[calc(100dvh-2rem)] max-md:top-4 max-md:translate-y-0 max-md:data-[state=open]:![--tw-enter-translate-y:-0.5rem] max-md:data-[state=closed]:![--tw-exit-translate-y:-0.5rem] sm:max-w-lg [&>button:last-child]:top-3.5"
          data-testid="invoice-item-dialog"
          tabIndex={-1}
          onOpenAutoFocus={(event) => {
            event.preventDefault();

            // a new item starts with its name. Not on a phone, where the keyboard would
            // cover half the fields, nor on an edit, which can be about any field
            const nameField =
              isNew && !isPhone
                ? document.querySelector<HTMLTextAreaElement>(
                    `#itemName${index}`,
                  )
                : null;

            (nameField ?? (event.currentTarget as HTMLElement)).focus();
            // a copy comes with its name filled in, and typing should add to the end of it
            nameField?.setSelectionRange(
              nameField.value.length,
              nameField.value.length,
            );
          }}
          onCloseAutoFocus={(event) => {
            // opened from code rather than a Radix trigger, so there is none to return to
            event.preventDefault();
            onCloseAutoFocus();
          }}
        >
          <DialogHeader className="shrink-0 border-b border-slate-200 px-6 py-4 text-left max-md:px-4">
            <DialogTitle className="text-base">{title}</DialogTitle>
            <DialogDescription className="sr-only">
              {isNew
                ? "The item is added to the invoice when you press Add item."
                : "The invoice changes when you press Save."}
            </DialogDescription>
          </DialogHeader>

          <form
            ref={formRef}
            id={formId}
            noValidate
            className="min-h-0 overflow-y-auto overscroll-contain px-6 py-4 max-md:px-4"
            onSubmit={(event) => {
              event.preventDefault();
              // the dialog is a React child of the invoice form
              event.stopPropagation();
              void save();
            }}
          >
            <DraftItemTotalsSync
              control={control}
              index={index}
              setValue={setValue}
            />
            <InvoiceItemFields
              control={control}
              index={index}
              errors={errors}
              currency={initialDraft.currency}
              template={initialDraft.template}
              taxLabelText={taxLabelText}
              numberFormatLocale={numberFormatLocale}
              language={initialDraft.language}
              getValues={getValues}
              setValue={setValue}
              clearErrors={clearErrors}
              columnsToName={columnsToName}
            />
          </form>

          <DialogFooter className="shrink-0 flex-row gap-2 border-t border-slate-200 px-6 py-3 max-md:px-4">
            <Button
              variant="outline"
              className="max-md:h-11 max-md:flex-1"
              onClick={requestClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form={formId}
              className="max-md:h-11 max-md:flex-1"
            >
              {isNew ? "Add item" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDiscardDialog
        open={isConfirmDiscardOpen}
        onOpenChange={setIsConfirmDiscardOpen}
        onDiscard={onClose}
        entityName="this item"
      />
    </>
  );
}

/**
 * Keeps the draft item's calculated amounts in step with its fields. Renders nothing; its
 * own component so that only it re-renders on every keystroke, like `ItemTotalsSync`.
 * It looks at this item alone, so another item's error doesn't freeze the amounts here.
 */
function DraftItemTotalsSync({
  control,
  index,
  setValue,
}: DraftItemTotalsSyncProps) {
  const item = useWatch({ control, name: `items.${index}` });

  useEffect(() => {
    // half-typed input (a cleared quantity) keeps the last valid amounts
    if (!invoiceItemSchema.safeParse(item).success) return;

    const totals = calculateItemTotals(item);

    if (!totals) return;

    for (const key of CALCULATED_AMOUNTS) {
      if (item[key] !== totals[key]) {
        setValue(`items.${index}.${key}`, totals[key]);
      }
    }
  }, [item, index, setValue]);

  return null;
}

const CALCULATED_AMOUNTS = [
  "discountAmount",
  "netAmount",
  "vatAmount",
  "preTaxAmount",
] as const;

interface DraftItemTotalsSyncProps {
  control: Control<InvoiceData>;
  /** Position of the item in the draft's `items`. */
  index: number;
  setValue: UseFormSetValue<InvoiceData>;
}

interface InvoiceItemDialogProps {
  isOpen: boolean;
  /** The invoice as the dialog opened, with a new item already in its `items`. */
  initialDraft: InvoiceData;
  /** What the fields held when a layout switch rebuilt the form under the open dialog. */
  unsavedDraft: InvoiceData | null;
  /** Position of the edited or new item in the draft's `items`. */
  index: number;
  /** Adding an item rather than editing one. */
  isNew: boolean;
  /** Position of the item a new one was copied from; `null` when it starts empty. */
  copiedFrom: number | null;
  /** The invoice's number format, already resolved against its language. */
  numberFormatLocale: SupportedNumberFormatLocale;
  /** Called with the draft on every edit. Must keep its identity between renders. */
  onDraftChange: (draft: InvoiceData) => void;
  /** Called with a valid draft, to write it to the invoice and close. */
  onSave: (draft: InvoiceData) => void;
  /** Closes the dialog without saving. */
  onClose: () => void;
  /** Places focus once the dialog has closed. */
  onCloseAutoFocus: () => void;
}
