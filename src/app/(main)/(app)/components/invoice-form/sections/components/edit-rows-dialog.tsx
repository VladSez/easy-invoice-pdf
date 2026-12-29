import { SlidersHorizontal } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useIsPhoneWidth } from "@/hooks/use-media-query";

/**
 * An "Edit rows" button and its dialog: an outlined button on a card, with a tooltip
 * saying what it's for, opening a dialog of rename chips and "In PDF" switches. The totals
 * card opens its "Totals rows" with it, and the "Show in PDF" row its number
 * column and summary table settings.
 */
export function EditRowsDialog({
  title,
  tooltip,
  triggerLabel = "Edit rows",
  description,
  children,
}: EditRowsDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);

  // closing the dialog hands focus back to the button, which would pop the tooltip up
  // again; it waits until the pointer or focus leaves
  const isTooltipSuppressedRef = useRef(false);

  // the button names the dialog; the tooltip says what it's for. Phones get none, as
  // there is no hover and the dialog's description says it
  const isPhone = useIsPhoneWidth() ?? false;

  // outlined, so it reads as a button on the grey card rather than a label
  const triggerButton = (
    <DialogTrigger asChild>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-1.5 px-2.5 text-[13px] font-normal text-slate-700"
      >
        <SlidersHorizontal className="size-3.5" aria-hidden="true" />
        {triggerLabel}
      </Button>
    </DialogTrigger>
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {isPhone ? (
        triggerButton
      ) : (
        // its own provider, for the delay: the app's opens tooltips at once, which
        // would flash as the pointer crosses the card
        <TooltipProvider delayDuration={500}>
          <Tooltip
            open={isTooltipOpen && !isOpen}
            onOpenChange={(nextOpen) => {
              if (nextOpen && isTooltipSuppressedRef.current) return;

              setIsTooltipOpen(nextOpen);
            }}
          >
            <TooltipTrigger
              asChild
              onPointerLeave={() => {
                isTooltipSuppressedRef.current = false;
              }}
              onBlur={() => {
                isTooltipSuppressedRef.current = false;
              }}
            >
              {triggerButton}
            </TooltipTrigger>
            <TooltipContent side="top" className="px-2 py-1 text-xs">
              {tooltip}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
      <DialogContent
        // the panel only holds focus until Tab reaches a row, so it draws no outline
        // of its own around the whole dialog
        className="max-w-md outline-none sm:max-w-md"
        // without a description, says so, or Radix warns that one is missing
        {...(description ? {} : { "aria-describedby": undefined })}
        onCloseAutoFocus={() => {
          isTooltipSuppressedRef.current = true;
        }}
        // focus the dialog, not its first chip, whose tooltip would pop up over the
        // rows before anything is picked
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          if (event.currentTarget instanceof HTMLElement) {
            event.currentTarget.focus();
          }
        }}
      >
        <DialogHeader className="text-left">
          {/* both can hold the tax label, up to 50 letters without a space, which
              would otherwise widen the dialog past the screen */}
          {/* the end padding keeps a full first line clear of the close button */}
          <DialogTitle className="pe-7 [overflow-wrap:anywhere]">
            {title}
          </DialogTitle>
          {description ? (
            <DialogDescription className="[overflow-wrap:anywhere]">
              {description}
            </DialogDescription>
          ) : null}
        </DialogHeader>
        <ul className="flex flex-col gap-1.5 text-sm">{children}</ul>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button">Done</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface EditRowsDialogProps {
  /** The dialog's title, e.g. "Totals rows". */
  title: string;
  /** What the button is for, in a tooltip on desktop. */
  tooltip: string;
  /** The button's text; "Edit rows" unless given. */
  triggerLabel?: string;
  /** The dialog's line under its title: which rows repeat or say little. Optional, for a
   *  dialog whose rows explain themselves or carry their own notes. */
  description?: React.ReactNode;
  /** The dialog's rows, as list items. */
  children: React.ReactNode;
}
