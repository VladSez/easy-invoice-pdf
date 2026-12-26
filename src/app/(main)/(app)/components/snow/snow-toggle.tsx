"use client";

import { CustomTooltip } from "@/components/ui/tooltip";
import { trackEvent } from "@/lib/analytics/track-event";

import { IceSurface } from "./ice-surface";
import { SnowGlobe } from "./snow-globe";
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
          className="group size-8 shrink-0 rounded-full transition-transform duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:scale-[0.96] lg:size-9"
        >
          <SnowGlobe isOn={isOn} />
        </button>
      }
      className="border-sky-300 bg-gradient-to-b from-sky-50 to-sky-200"
      content={
        <>
          <IceSurface />
          {isOn ? "Hide snow and snowman" : "Show snow and snowman"}
        </>
      }
    />
  );
}
