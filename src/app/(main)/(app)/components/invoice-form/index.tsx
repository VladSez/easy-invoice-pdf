"use client";

import * as Sentry from "@sentry/nextjs";
import dayjs from "dayjs";
import { memo, useCallback, useEffect, useState, type RefObject } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { useDebouncedCallback } from "use-debounce";

import {
  getAppStorageItem,
  setAppStorageItem,
} from "@/app/(main)/(app)/utils/app-local-storage";
import { updateAppMetadata } from "@/app/(main)/(app)/utils/get-app-metadata";
import {
  ACCORDION_STATE_LOCAL_STORAGE_KEY,
  accordionSchema,
  invoiceSchema,
  PDF_DATA_LOCAL_STORAGE_KEY,
  resolveNumberFormatLocale,
  type AccordionState,
  type InvoiceData,
} from "@/app/schema";
import { Legend } from "@/components/legend";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { trackEvent } from "@/lib/analytics/track-event";
import { zodResolverForOutput } from "@/lib/zod-resolver-for-output";
import type { NonReadonly, Prettify } from "@/types";

import { ItemTotalsSync } from "./item-totals-sync";
import { BuyerInformation } from "./sections/buyer-information";
import { GeneralInformation } from "./sections/general-information";
import { InvoiceClosing } from "./sections/invoice-closing";
import { InvoiceItems, type ItemDialogState } from "./sections/invoice-items";
import { SellerInformation } from "./sections/seller-information";
import { formErrorsToToast } from "./utils/form-errors-to-toast";
import { getColumnSwitchesToCarry } from "./utils/get-column-switches-to-carry";
import { getInvoiceUnderDialog } from "./utils/invoice-item-draft";

/**
 * Time in milliseconds to debounce updates in the invoice form,
 * e.g. for delayed applying of changes before persisting/syncing.
 */
const DEBOUNCE_TIMEOUT = 500;

/** Fields the signature pad writes, already debounced by the pad's own pause. */
const SIGNATURE_FIELDS: ReadonlySet<string> = new Set([
  "personAuthorizedToReceiveSignature",
  "personAuthorizedToIssueSignature",
] satisfies Array<keyof InvoiceData>);

/**
 * Default values for the invoice form's accordion sections.
 * These correspond to the different sections of the form that can be expanded or collapsed.
 */
const DEFAULT_ACCORDION_VALUES = [
  "general",
  "seller",
  "buyer",
  "invoiceItems",
] as const;

const ACCORDION_GENERAL = DEFAULT_ACCORDION_VALUES[0];
const ACCORDION_SELLER = DEFAULT_ACCORDION_VALUES[1];
const ACCORDION_BUYER = DEFAULT_ACCORDION_VALUES[2];
const ACCORDION_ITEMS = DEFAULT_ACCORDION_VALUES[3];

type AccordionKeys = Array<(typeof DEFAULT_ACCORDION_VALUES)[number]>;

interface InvoiceFormProps {
  invoiceData: InvoiceData;
  handleInvoiceDataChange: (updatedData: InvoiceData) => void;
  isMobile?: boolean;
  /**
   * Filled in with a getter returning the form's current values, or `null` when the form
   * has validation errors. The parent only needs this when the user clicks "Get link", so
   * it asks at that moment rather than mirroring form state into its own render.
   */
  currentInvoiceFormDataRef?: RefObject<(() => InvoiceData | null) | null>;
  /**
   * Filled in with a function that commits a pending (debounced) edit immediately, so the
   * parent can flush the form before the user's attention moves elsewhere.
   */
  flushPendingChangesRef?: RefObject<(() => void) | null>;
  /** Keeps an open item dialog and its unsaved edits when the layout switches. */
  openItemDialogRef?: RefObject<ItemDialogState | null>;
}

export const InvoiceForm = memo(function InvoiceForm({
  invoiceData,
  handleInvoiceDataChange,
  isMobile = false,
  currentInvoiceFormDataRef,
  flushPendingChangesRef,
  openItemDialogRef,
}: InvoiceFormProps) {
  // a form rebuilt for the other layout under an open item dialog continues from what the
  // last one held, as `invoiceData` misses edits made while any field was invalid
  const [invoiceUnderDialog] = useState(() => {
    return openItemDialogRef?.current
      ? getInvoiceUnderDialog(openItemDialogRef.current)
      : null;
  });

  // until the parent has those edits too, the saved seller and buyer to select come from
  // the same invoice as the fields
  const [invoiceDataOnMount] = useState(invoiceData);
  const shownInvoiceData =
    invoiceUnderDialog && invoiceData === invoiceDataOnMount
      ? invoiceUnderDialog
      : invoiceData;

  const form = useForm<InvoiceData>({
    resolver: zodResolverForOutput(invoiceSchema),
    defaultValues: invoiceUnderDialog ?? invoiceData,
    mode: "onChange",
  });

  const {
    control,
    setValue,
    getValues,
    formState: { errors },
    watch,
    trigger,
    clearErrors,
  } = form;

  const currency = useWatch({ control, name: "currency" });

  const dateOfIssue = useWatch({ control, name: "dateOfIssue" });
  const language = useWatch({ control, name: "language" });

  const { fields, append, insert, remove } = useFieldArray({
    control,
    name: "items",
  });

  // top level of component
  const debouncedShowFormErrorsToast = useDebouncedCallback(
    () => {
      return formErrorsToToast({ errors, isMobile });
    },
    isMobile ? 3000 : 1000,
  );

  // regenerate pdf on every input change with debounce
  const debouncedRegeneratePdfOnFormChange = useDebouncedCallback(
    async (data: InvoiceData) => {
      // close those toasts after user has made changes to the form for better UX
      toast.dismiss("form-errors-error-toast");
      toast.dismiss("invoice-has-changed-toast");
      toast.dismiss("invalid-invoice-url-error-toast");
      toast.dismiss("unable-to-share-invoice-form-errors-toast");

      // TODO: double check if we need this code, because we already save to local storage in the page.client.tsx (parent component) (line: 267) useEffect "Save to localStorage whenever data changes on form update"
      try {
        // trigger form validations
        const ok = await trigger(undefined, { shouldFocus: true });

        if (!ok) {
          // show errors to the user
          // Debounce error toast to avoid showing too fast
          debouncedShowFormErrorsToast();

          return;
        }

        const validatedData = invoiceSchema.parse(data);

        const stringifiedData = JSON.stringify(validatedData);

        // Persisting is best-effort and must never gate `onSubmit`: when storage is
        // unavailable (an iOS in-app webview exposes `localStorage` as `null`) an
        // unguarded write threw here, so the edit never reached the parent and the PDF
        // preview stayed frozen on the previous version for the whole session.
        setAppStorageItem({
          key: PDF_DATA_LOCAL_STORAGE_KEY,
          value: stringifiedData,
        });

        // pass the updated data to the parent component, to update the invoice data state (use state hook)
        onSubmit(validatedData);
      } catch (error) {
        console.error("Error regenerating invoice from form change:", error);

        Sentry.captureException(error);
      }
    },
    // debounce delay in ms
    DEBOUNCE_TIMEOUT,
  );

  // Let the parent read the form at click time: both whether it is valid, and what is
  // currently in it.
  //
  // Both used to lag by DEBOUNCE_TIMEOUT. The validity flag was pushed up from inside
  // debouncedRegeneratePdfOnFormChange, and the data the parent shares is only committed
  // on that same debounce. `mode: "onChange"` renders the inline error immediately, so
  // for those 500ms the user could see "Net price is required" and still have "Get link"
  // produce a link for an invalid invoice, and a click just after any edit shared the
  // pre-edit snapshot. Reading on demand cannot go stale, and the answer is only ever
  // needed in an event handler — never during render.
  //
  // `formState.errors` covers both validation paths: onChange populates it per field, and
  // the debounced trigger(undefined) fills in fields the user never touched.
  useEffect(() => {
    if (!currentInvoiceFormDataRef) {
      return;
    }

    // This function allows the parent component to access the current state of the invoice form data.
    // It checks if there are any validation errors in the form (via formState.errors).
    // If errors exist, it returns null, indicating the form data is not currently valid.
    // Otherwise, it returns the current form values.
    currentInvoiceFormDataRef.current = () => {
      if (Object.keys(form.formState.errors).length > 0) {
        // There are validation errors; signal invalid data to the parent.
        return null;
      }
      // No validation errors; provide the current form values to the parent.
      return form.getValues();
    };

    return () => {
      currentInvoiceFormDataRef.current = null;
    };
  }, [form, currentInvoiceFormDataRef]);

  // IMPORTANT
  // TODO: rewrite to subscribe()? https://react-hook-form.com/docs/useform/subscribe
  // subscribe to form changes to regenerate pdf on every input change
  useEffect(() => {
    const subscription = watch((value, { name }) => {
      void debouncedRegeneratePdfOnFormChange(value as unknown as InvoiceData);

      // the signature pad already waited for the signer to pause, so don't wait again
      if (name && SIGNATURE_FIELDS.has(name)) {
        void debouncedRegeneratePdfOnFormChange.flush();
      }
    });

    return () => {
      return subscription.unsubscribe();
    };
  }, [debouncedRegeneratePdfOnFormChange, watch]);

  // edits the last form hadn't handed over yet still have to reach the parent
  useEffect(() => {
    if (invoiceUnderDialog) {
      void debouncedRegeneratePdfOnFormChange(getValues());
    }
  }, [debouncedRegeneratePdfOnFormChange, getValues, invoiceUnderDialog]);

  // Hands the parent a way to commit a pending edit right away instead of waiting out the
  // debounce. The mobile tabs use it when the user leaves the form for the PDF preview, so
  // the preview shows what was just typed instead of the previous version for half a second.
  useEffect(() => {
    if (!flushPendingChangesRef) {
      return;
    }

    flushPendingChangesRef.current = () => {
      // a no-op when nothing is pending
      void debouncedRegeneratePdfOnFormChange.flush();
    };

    return () => {
      flushPendingChangesRef.current = null;
    };
  }, [debouncedRegeneratePdfOnFormChange, flushPendingChangesRef]);

  const template = useWatch({ control, name: "template" });
  const taxLabelText = useWatch({ control, name: "taxLabelText" }) || "VAT";
  const selectedNumberFormatLocale = useWatch({
    control,
    name: "numberFormatLocale",
  });
  const numberFormatLocale = resolveNumberFormatLocale({
    language,
    numberFormatLocale: selectedNumberFormatLocale,
  });

  /**
   * Remove an invoice item from the form and trigger the form update
   *
   * @param index - The index of the invoice item to remove
   */
  const handleRemoveInvoiceItem = useCallback(
    (index: number) => {
      // read at click time rather than watched, so item edits don't re-render the form
      const carriedSwitches = getColumnSwitchesToCarry({
        items: getValues("items"),
        index,
      });

      // the one row only: rewriting the whole `items` array would re-key every card, and
      // a card with an open, still-empty editor (a discount) would remount and close it
      remove(index);

      if (carriedSwitches) {
        for (const [key, isVisible] of Object.entries(carriedSwitches)) {
          setValue(
            `items.0.${key as keyof typeof carriedSwitches}`,
            isVisible,
            { shouldDirty: true },
          );
        }
      }

      toast.success("Invoice item removed successfully", {
        id: "invoice-item-removed-success",
        closeButton: true,
        richColors: true,
        position: isMobile ? "top-center" : "bottom-right",
      });

      // analytics track event
      trackEvent({ event: "remove_invoice_item" });
    },
    [getValues, setValue, remove, isMobile],
  );

  const onSubmit = (data: InvoiceData) => {
    // pass the updated data to the parent component
    handleInvoiceDataChange(data);

    // update the `invoiceLastUpdatedAt` timestamp when the form is submitted (i.e. invoice is regenerated)
    // this is used to display the last updated at timestamp in the invoice preview
    updateAppMetadata((current) => {
      return {
        ...current,
        invoiceLastUpdatedAt: dayjs().toISOString(),
      };
    });
  };

  /**
   * All open accordion sections will be in the array of strings
   * ['general', 'seller', 'invoiceItems'] -> means that general, seller and invoiceItems accordion sections are open
   * [] -> means that all accordion sections are closed
   */
  const [accordionValues, setAccordionValues] = useState<
    Prettify<AccordionKeys>
  >(() => {
    // Try to load from localStorage
    try {
      const savedState = getAppStorageItem(ACCORDION_STATE_LOCAL_STORAGE_KEY);

      if (savedState) {
        const parsedState = JSON.parse(savedState) as AccordionState;

        const validatedState = accordionSchema.safeParse(parsedState);

        if (validatedState.success) {
          const arrayOfOpenSections = Object.entries(validatedState.data)
            .filter(([_, isOpen]) => {
              return isOpen;
            })
            .map(([section]) => {
              return section;
            }) as Prettify<AccordionKeys>;

          return arrayOfOpenSections;
        }
      }
    } catch (error) {
      console.error("Error loading accordion state:", error);

      Sentry.captureException(error);
    }

    // Default to all sections open if no valid state found
    return DEFAULT_ACCORDION_VALUES as NonReadonly<
      typeof DEFAULT_ACCORDION_VALUES
    >;
  });

  // Save accordion state changes to localStorage
  const handleAccordionValueChange = (value: Prettify<AccordionKeys>) => {
    setAccordionValues(value);

    try {
      // parse the value to the accordion schema
      const stateToSave = accordionSchema.parse({
        general: value.includes(ACCORDION_GENERAL),
        seller: value.includes(ACCORDION_SELLER),
        buyer: value.includes(ACCORDION_BUYER),
        invoiceItems: value.includes(ACCORDION_ITEMS),
      });

      setAppStorageItem({
        key: ACCORDION_STATE_LOCAL_STORAGE_KEY,
        value: JSON.stringify(stateToSave),
      });
    } catch (error) {
      console.error("Error saving accordion state:", error);

      Sentry.captureException(error);
    }
  };

  return (
    <form className="relative mb-4 space-y-3.5">
      <ItemTotalsSync
        control={control}
        getValues={getValues}
        setValue={setValue}
      />
      <Accordion
        type="multiple"
        value={accordionValues}
        onValueChange={handleAccordionValueChange}
        className="space-y-4"
      >
        {/* General Information */}
        <AccordionItem
          value={ACCORDION_GENERAL}
          className="rounded-lg border shadow"
          data-testid={`general-information-section`}
        >
          <AccordionTrigger className="px-4 py-3">
            <Legend>General Information</Legend>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <GeneralInformation
              control={control}
              errors={errors}
              setValue={setValue}
              dateOfIssue={dateOfIssue}
              isMobile={isMobile}
            />
          </AccordionContent>
        </AccordionItem>

        {/* Seller Information */}
        <AccordionItem
          value={ACCORDION_SELLER}
          className="rounded-lg border shadow"
          data-testid={`seller-information-section`}
        >
          <AccordionTrigger className="px-4 py-3">
            <div className="flex items-center gap-2">
              <Legend>Seller Information</Legend>
            </div>
          </AccordionTrigger>
          <div className="px-4 pb-4">
            <SellerInformation
              control={control}
              setValue={setValue}
              invoiceData={shownInvoiceData}
              isMobile={isMobile}
            />
          </div>
        </AccordionItem>

        {/* Buyer Information */}
        <AccordionItem
          value={ACCORDION_BUYER}
          className="rounded-lg border shadow"
          data-testid={`buyer-information-section`}
        >
          <AccordionTrigger className="px-4 py-3">
            <div className="flex items-center gap-2">
              <Legend>Buyer Information</Legend>
            </div>
          </AccordionTrigger>
          <div className="px-4 pb-4">
            <BuyerInformation
              control={control}
              setValue={setValue}
              invoiceData={shownInvoiceData}
              isMobile={isMobile}
            />
          </div>
        </AccordionItem>

        {/* Items and pricing */}
        <AccordionItem
          value={ACCORDION_ITEMS}
          className="rounded-lg border shadow"
          data-testid={`invoice-items-section`}
        >
          <AccordionTrigger className="px-4 py-3">
            <Legend>Items and pricing</Legend>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <InvoiceItems
              control={control}
              fields={fields}
              handleRemoveInvoiceItem={handleRemoveInvoiceItem}
              errors={errors}
              currency={currency}
              append={append}
              insert={insert}
              template={template}
              taxLabelText={taxLabelText}
              numberFormatLocale={numberFormatLocale}
              language={language}
              getValues={getValues}
              setValue={setValue}
              clearErrors={clearErrors}
              openItemDialogRef={openItemDialogRef}
            />
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Totals, notes and the optional parts of the PDF footer */}
      <div className="mt-5">
        <InvoiceClosing
          control={control}
          errors={errors}
          getValues={getValues}
          setValue={setValue}
          currency={currency}
          template={template}
          numberFormatLocale={numberFormatLocale}
          taxLabelText={taxLabelText}
        />
      </div>
    </form>
  );
});
