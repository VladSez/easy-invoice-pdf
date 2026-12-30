import { ChevronUp } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Control } from "react-hook-form";

import { CollapseTooltip } from "@/app/(main)/(app)/components/invoice-form/sections/components/collapse-tooltip";
import { CollapsedPartyCard } from "@/app/(main)/(app)/components/invoice-form/sections/components/party-card";
import {
  getAppStorageItem,
  setAppStorageItem,
} from "@/app/(main)/(app)/utils/app-local-storage";
import {
  BUYER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY,
  type InvoiceData,
  type LocalStorageKey,
  SELLER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY,
} from "@/app/schema";
import { Button } from "@/components/ui/button";

/**
 * The invoice form's seller or buyer fields, with a Collapse button above the first and
 * after the last that folds them to a card. The browser remembers the choice, separately
 * for the seller and the buyer.
 */
export function CollapsiblePartyDetails({
  control,
  party,
  children,
}: CollapsiblePartyDetailsProps) {
  const storageKey = COLLAPSED_STORAGE_KEY[party];
  const [isCollapsed, setIsCollapsed] = useState(() => {
    return getAppStorageItem(storageKey) === "true";
  });
  const collapseButtonRef = useRef<HTMLButtonElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);

  const toggle = ({ shouldCollapse }: ToggleArgs) => {
    // rendered right away, so the button that takes the pressed one's place can get focus
    flushSync(() => {
      setIsCollapsed(shouldCollapse);
    });
    setAppStorageItem({ key: storageKey, value: String(shouldCollapse) });

    const nextButtonRef = shouldCollapse ? expandButtonRef : collapseButtonRef;

    nextButtonRef.current?.focus({ preventScroll: true });
  };

  const collapseFromEnd = () => {
    toggle({ shouldCollapse: true });
    // the fields above the pressed button are gone, which can leave the card out of view
    const expandButton = expandButtonRef.current;

    expandButton?.closest("[role=group]")?.scrollIntoView({ block: "nearest" });
    // on a short phone the card can be taller than the space, so its button comes first
    expandButton?.scrollIntoView({ block: "nearest" });
  };

  if (isCollapsed) {
    return (
      <CollapsedPartyCard
        control={control}
        party={party}
        expandButtonRef={expandButtonRef}
        onExpand={() => {
          toggle({ shouldCollapse: false });
        }}
      />
    );
  }

  const label = party === "seller" ? "Seller details" : "Buyer details";

  return (
    <div role="group" aria-label={label} className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-950">{label}</span>
        <CollapseTooltip action="collapse">
          <Button
            ref={collapseButtonRef}
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 px-2.5 text-[13px] font-normal text-slate-700"
            aria-label={`Collapse ${party} details`}
            onClick={() => {
              toggle({ shouldCollapse: true });
            }}
          >
            <ChevronUp className="size-3.5" />
            Collapse
          </Button>
        </CollapseTooltip>
      </div>
      {children}
      <CollapseTooltip action="collapse">
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-1.5 text-[13px] font-normal text-slate-700 max-md:h-10"
          aria-label={`Collapse ${party} details`}
          onClick={collapseFromEnd}
        >
          <ChevronUp className="size-3.5" />
          Collapse
        </Button>
      </CollapseTooltip>
    </div>
  );
}

const COLLAPSED_STORAGE_KEY = {
  seller: SELLER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY,
  buyer: BUYER_DETAILS_COLLAPSED_LOCAL_STORAGE_KEY,
} as const satisfies Record<string, LocalStorageKey>;

interface CollapsiblePartyDetailsProps {
  control: Control<InvoiceData>;
  party: "seller" | "buyer";
  /** The fields, shown while the details are open. */
  children: ReactNode;
}

interface ToggleArgs {
  shouldCollapse: boolean;
}
