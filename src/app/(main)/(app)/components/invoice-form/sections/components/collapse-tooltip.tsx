import type { ReactElement } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/** Says what a Collapse or Expand button does to the fields, on hover and keyboard focus. */
export function CollapseTooltip({ action, children }: CollapseTooltipProps) {
  return (
    <Tooltip delayDuration={300}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent collisionPadding={8} className="px-2 py-1 text-xs">
        {TOOLTIP_TEXT[action]}
      </TooltipContent>
    </Tooltip>
  );
}

const TOOLTIP_TEXT = {
  collapse: "Fold these fields into a short summary. Your PDF stays the same.",
  expand: "Show all fields to edit them",
} as const;

interface CollapseTooltipProps {
  action: keyof typeof TOOLTIP_TEXT;
  /** The button itself. */
  children: ReactElement;
}
