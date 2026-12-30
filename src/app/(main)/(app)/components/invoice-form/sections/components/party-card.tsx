import {
  Check,
  ChevronDown,
  CircleAlert,
  EyeOff,
  Pencil,
  Trash2,
} from "lucide-react";
import type { ReactNode, RefObject } from "react";
import { type Control, useFormState, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { CollapseTooltip } from "@/app/(main)/(app)/components/invoice-form/sections/components/collapse-tooltip";
import { getContactFields } from "@/app/(main)/(app)/components/invoice-form/sections/components/contact-fields";
import { CARD_ACTION_CLASS_NAME } from "@/app/(main)/(app)/components/invoice-form/sections/components/invoice-item-card";
import { getItemErrorMessages } from "@/app/(main)/(app)/utils/collapsed-item-summary";
import type { InvoiceData } from "@/app/schema";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Stands in for the seller or buyer fields while they are collapsed. */
export function CollapsedPartyCard({
  control,
  party,
  expandButtonRef,
  onExpand,
}: CollapsedPartyCardProps) {
  return (
    <PartyCard
      control={control}
      party={party}
      label={party === "seller" ? "Seller details" : "Buyer details"}
      testId={`${party}-details-card`}
    >
      <CollapseTooltip action="expand">
        <Button
          ref={expandButtonRef}
          variant="ghost"
          size="sm"
          className={cn(CARD_ACTION_CLASS_NAME, "text-slate-700")}
          aria-label={`Expand ${party} details`}
          onClick={onExpand}
        >
          <ChevronDown className="size-3.5" />
          Expand
        </Button>
      </CollapseTooltip>
    </PartyCard>
  );
}

/**
 * Stands in for the seller or buyer fields while a saved one is picked. Its details are
 * changed in the saved seller's or buyer's dialog, so they are not editable in the form.
 */
export function SavedPartyCard({
  control,
  party,
  onEdit,
  onDelete,
}: SavedPartyCardProps) {
  return (
    <PartyCard
      control={control}
      party={party}
      label={`Saved ${party}`}
      testId={`${party}-saved-card`}
      badge={
        <span className="inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2 text-xs font-medium text-emerald-700">
          <Check className="size-3" aria-hidden />
          Saved
        </span>
      }
    >
      <Button
        variant="ghost"
        size="sm"
        className={cn(CARD_ACTION_CLASS_NAME, "text-slate-700")}
        aria-label={`Edit ${party}`}
        onClick={() => {
          // dismiss any existing toast for better UX
          toast.dismiss();
          onEdit();
        }}
      >
        <Pencil className="size-3.5" />
        Edit
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          CARD_ACTION_CLASS_NAME,
          "ml-auto text-red-700 hover:bg-red-100 hover:text-red-700",
        )}
        aria-label={`Delete ${party}`}
        onClick={() => {
          // dismiss any existing toast for better UX
          toast.dismiss();
          onDelete();
        }}
      >
        <Trash2 className="size-3.5" />
        Delete
      </Button>
    </PartyCard>
  );
}

/**
 * The invoice's seller or buyer: the name and address, what needs fixing, every other
 * filled-in detail with the ones the PDF leaves out marked, and a strip of buttons.
 */
function PartyCard({
  control,
  party,
  label,
  testId,
  badge,
  children,
}: PartyCardProps) {
  // the form's own value, not `invoiceData`: that one only catches up after the form's
  // debounce, so the card would show the previous party for half a second after a pick.
  // Watched here rather than in the section, so typing in its fields does not re-render it
  const contact = useWatch({ control, name: party });
  // read here and not passed down: the sections are memoized, and an error can change
  // without any of their props changing
  const { errors } = useFormState({ control, name: party });

  const errorMessages = getItemErrorMessages(errors[party]);
  const hasErrors = errorMessages.length > 0;
  const name = contact.name.trim();
  const address = contact.address.trim();
  // the name and address head the card, so the list starts after them
  const fields = getContactFields(contact).filter(({ field }) => {
    return field !== "name" && field !== "address";
  });

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        // ph-no-capture: keeps names, addresses and bank details out of PostHog autocapture
        "ph-no-capture overflow-hidden rounded-xl border border-slate-200 bg-white text-sm",
        hasErrors && "border-red-300",
      )}
      data-testid={testId}
    >
      <header className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <p
            className={cn(
              "text-pretty",
              name ? "font-semibold text-slate-900" : "text-slate-500",
            )}
          >
            {name || "No name yet"}
          </p>
          {address ? (
            <p className="mt-0.5 whitespace-pre-line text-slate-500">
              {address}
            </p>
          ) : null}
          {hasErrors ? (
            <ul className="mt-1.5 space-y-0.5 text-xs text-red-700">
              {errorMessages.map((message) => {
                return (
                  <li key={message} className="flex items-start gap-1.5">
                    <CircleAlert
                      className="mt-px size-3.5 shrink-0"
                      aria-hidden
                    />
                    {message}
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
        {badge}
      </header>

      {fields.length > 0 ? (
        <dl className="space-y-2.5 border-t border-slate-200 px-4 pb-4 pt-3">
          {fields.map(({ field, label: fieldLabel, value, isHidden }) => {
            return (
              // the value drops under its label once the card is too narrow for both
              <div key={field} className="flex flex-wrap gap-x-3 gap-y-0.5">
                <dt className="min-w-0 basis-[7.5rem] text-slate-500 [overflow-wrap:anywhere]">
                  {fieldLabel}
                </dt>
                <dd className="flex min-w-40 flex-1 flex-wrap items-center gap-x-2 gap-y-1 [overflow-wrap:anywhere]">
                  <span
                    className={cn(
                      "min-w-0 whitespace-pre-line tabular-nums",
                      isHidden ? "text-slate-500" : "text-slate-900",
                    )}
                  >
                    {value}
                  </span>
                  {isHidden ? (
                    <span className="inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 px-2 text-xs font-medium text-slate-600">
                      <EyeOff className="size-3" aria-hidden />
                      Hidden in PDF
                    </span>
                  ) : null}
                </dd>
              </div>
            );
          })}
        </dl>
      ) : null}

      <div className="flex items-center border-t border-slate-200 bg-slate-50 px-2 py-1">
        {children}
      </div>
    </div>
  );
}

interface PartyCardBaseProps {
  control: Control<InvoiceData>;
  party: "seller" | "buyer";
}

interface CollapsedPartyCardProps extends PartyCardBaseProps {
  /** Gets focus when the fields fold to this card. */
  expandButtonRef: RefObject<HTMLButtonElement | null>;
  /** Opens the fields in the card's place. */
  onExpand: () => void;
}

interface SavedPartyCardProps extends PartyCardBaseProps {
  /** Opens the dialog that edits the saved seller or buyer. */
  onEdit: () => void;
  /** Asks whether to delete the saved seller or buyer. */
  onDelete: () => void;
}

interface PartyCardProps extends PartyCardBaseProps {
  /** Names the card for screen readers. */
  label: string;
  testId: string;
  /** Shown in the card's top right corner. */
  badge?: ReactNode;
  /** The buttons in the strip at the bottom. */
  children: ReactNode;
}
