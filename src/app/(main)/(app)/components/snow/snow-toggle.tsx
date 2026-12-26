"use client";

import { useState } from "react";

import { CustomTooltip } from "@/components/ui/tooltip";
import { trackEvent } from "@/lib/analytics/track-event";

import { IceSurface } from "./ice-surface";
import { SnowGlobe } from "./snow-globe";
import { setIsSnowOn, useSnow } from "./use-snow";

/** Turns the snowflakes and the snowman on and off. Renders nothing when snow is unavailable. */
export function SnowToggle() {
  const snow = useSnow();
  const isOn = snow === "on";
  // The label the tooltip opened with. A click closes the tooltip and flips the snow at once,
  // and "Show" is wider than "Hide", so a live label would make the fading tooltip jump
  const [isOnWhenTooltipOpened, setIsOnWhenTooltipOpened] = useState(isOn);

  if (snow === "unavailable") return null;

  const handleTooltipOpenChange = (open: boolean) => {
    if (open) setIsOnWhenTooltipOpened(isOn);
  };

  const handleClick = () => {
    setIsSnowOn(!isOn);
    trackEvent({ event: "snow_toggled", data: { isOn: !isOn } });
  };

  return (
    <CustomTooltip
      side="bottom"
      onOpenChange={handleTooltipOpenChange}
      trigger={
        // `will-change-transform` keeps the button on its own layer all the time. Otherwise
        // Safari gives it one only while the press shrinks it, and the corner sits at a
        // fractional x, so the star button beside it snaps a pixel right and back on every tap
        <button
          type="button"
          onClick={handleClick}
          aria-label="Snow"
          aria-pressed={isOn}
          data-testid="snow-toggle"
          className="group size-8 shrink-0 rounded-full transition-transform duration-200 ease-out will-change-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:scale-[0.96] lg:size-9"
        >
          <SnowGlobe isOn={isOn} />
        </button>
      }
      className="border-sky-300 bg-gradient-to-b from-sky-50 to-sky-200"
      content={
        <>
          <IceSurface />
          {isOnWhenTooltipOpened
            ? "Hide snow and snowman"
            : "Show snow and snowman"}
        </>
      }
    />
  );
}
