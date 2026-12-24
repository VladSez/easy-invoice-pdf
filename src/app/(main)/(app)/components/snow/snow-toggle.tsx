"use client";

import { SnowflakeIcon } from "lucide-react";

import { CustomTooltip } from "@/components/ui/tooltip";
import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";

import { setIsSnowOn, useSnow } from "./use-snow";

/** Turns the snow on and off. Renders nothing when snow is unavailable. */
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
            "flex size-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white shadow-sm transition-[color,background-color,transform] duration-200 ease-out hover:bg-slate-50 active:scale-[0.96] lg:size-9",
            isOn ? "text-slate-900" : "text-slate-500",
          )}
        >
          <SnowflakeIcon className="size-4" aria-hidden="true" />
        </button>
      }
      content={isOn ? "Turn off snow" : "Turn on snow"}
    />
  );
}
