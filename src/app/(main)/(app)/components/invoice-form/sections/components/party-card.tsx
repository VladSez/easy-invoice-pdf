import { CircleAlert, EyeOff, Pencil } from "lucide-react";
import type { RefObject } from "react";
import { type Control, useFormState, useWatch } from "react-hook-form";

import { getContactFields } from "@/app/(main)/(app)/components/invoice-form/sections/components/contact-fields";
import { CARD_ACTION_CLASS_NAME } from "@/app/(main)/(app)/components/invoice-form/sections/components/invoice-item-card";
import { getItemErrorMessages } from "@/app/(main)/(app)/utils/collapsed-item-summary";
import type { InvoiceData } from "@/app/schema";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The invoice's seller or buyer as a card: name, address, tax number and email, or, when a
 * detail is invalid, what needs fixing. It has the look of an invoice item's card; clicking
 * the summary opens the fields, like Edit does.
 */
export function PartyCard({
  control,
  party,
  editButtonRef,
  onEdit,
}: PartyCardProps) {
  const contact = useWatch({ control, name: party });
  // read here and not passed down: the sections are memoized, and an error can change
  // without any of their props changing
  const { errors } = useFormState({ control, name: party });

  const errorMessages = getItemErrorMessages(errors[party]);
  const hasErrors = errorMessages.length > 0;
  const name = contact.name.trim();
  const address = contact.address.trim();
  const details = getContactFields(contact).filter(({ field }) => {
    return field === "vatNo" || field === "email";
  });

  return (
    <div
      role="group"
      aria-label={party === "seller" ? "Seller details" : "Buyer details"}
      className={cn(
        "overflow-hidden rounded-xl border border-slate-200 bg-white text-sm",
        hasErrors && "border-red-300",
      )}
      data-testid={`${party}-details-card`}
    >
      {/* a larger target for the pointer than Edit, which does the same for the
          keyboard, so this one stays out of the tab order */}
      <button
        type="button"
        tabIndex={-1}
        onClick={onEdit}
        className="flex w-full flex-col gap-1 px-4 py-3 text-left text-xs text-slate-500 transition-colors duration-150 ease-out [overflow-wrap:anywhere] focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-slate-50"
      >
        <span
          className={cn(
            // a name can run to 500 characters; the fields show all of it
            "line-clamp-3 text-sm",
            name ? "font-semibold text-slate-950" : "text-slate-500",
          )}
        >
          {name || "No name yet"}
        </span>
        {address ? (
          <span className="line-clamp-4 whitespace-pre-line">{address}</span>
        ) : null}

        {hasErrors ? (
          <span className="flex flex-col gap-0.5 text-red-700">
            {errorMessages.map((message) => {
              return (
                <span key={message} className="flex items-start gap-1.5">
                  <CircleAlert
                    className="mt-px size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {message}
                </span>
              );
            })}
          </span>
        ) : (
          details.map(({ field, label, value, isHidden }) => {
            return (
              <span
                key={field}
                className="flex flex-wrap items-center gap-x-2 gap-y-1"
              >
                <span
                  className={cn(
                    "line-clamp-3 min-w-0",
                    isHidden && "text-slate-400",
                  )}
                >
                  {/* an email needs no label; a tax number reads as one only with it */}
                  {field === "vatNo" ? `${label} ${value}` : value}
                </span>
                {isHidden ? (
                  <span className="inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 px-2 font-medium text-slate-500">
                    <EyeOff className="size-3" aria-hidden />
                    Hidden on invoice
                  </span>
                ) : null}
              </span>
            );
          })
        )}
      </button>

      <div className="flex items-center border-t border-slate-200 bg-slate-50 px-2 py-1">
        <Button
          ref={editButtonRef}
          variant="ghost"
          size="sm"
          className={cn(CARD_ACTION_CLASS_NAME, "text-slate-700")}
          aria-label={`Edit ${party} details`}
          onClick={onEdit}
        >
          <Pencil className="size-3.5" />
          Edit
        </Button>
      </div>
    </div>
  );
}

interface PartyCardProps {
  control: Control<InvoiceData>;
  party: "seller" | "buyer";
  /** Gets focus when the fields fold to this card. */
  editButtonRef: RefObject<HTMLButtonElement | null>;
  /** Opens the fields in the card's place. */
  onEdit: () => void;
}
