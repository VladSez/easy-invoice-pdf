"use client";

import { SnowflakeIcon } from "lucide-react";

import { CustomTooltip } from "@/components/ui/tooltip";
import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";

import { setIsSnowOn, useSnow } from "./use-snow";

/** Turns the snowflakes and the snowman on and off. Renders nothing when snow is unavailable. */
export function SnowToggle() {
  const snow = useSnow();

  if (snow === "unavailable") return null;

  const isOn = snow === "on";

  const handleClick = () => {
    setIsSnowOn(!isOn);
    trackEvent({ event: "snow_toggled", data: { isOn: !isOn } });
  };

  return (
    <CustomTooltip
      side="bottom"
      trigger={
        <button
          type="button"
          onClick={handleClick}
          aria-label="Snow"
          aria-pressed={isOn}
          data-testid="snow-toggle"
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full border shadow-sm transition-[color,background-color,border-color,transform] duration-200 ease-out active:scale-[0.96] lg:size-9",
            isOn
              ? "border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100"
              : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50",
          )}
        >
          <SnowflakeIcon className="size-4" aria-hidden="true" />
        </button>
      }
      content={isOn ? "Hide snow and snowman" : "Show snow and snowman"}
    />
  );
}
