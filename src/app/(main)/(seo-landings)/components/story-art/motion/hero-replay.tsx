"use client";

import { createContext, useContext, useState } from "react";
import { createPortal } from "react-dom";

import { ReplayButton } from "./replay-button";

/**
 * The hero's replay button lives in the drawn browser's address bar, where Safari puts
 * its reload button, rather than over the scene. The scene owns the clock, so it renders
 * the button; this portals it into the address bar's slot.
 */
export function HeroReplayProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  return (
    <HeroReplayContext.Provider value={{ slot, setSlot }}>
      {children}
    </HeroReplayContext.Provider>
  );
}

/** The address bar's right end. */
export function HeroReplaySlot() {
  const { setSlot } = useHeroReplayContext();

  return (
    <span
      ref={setSlot}
      className="absolute right-0.5 top-1/2 flex -translate-y-1/2"
    />
  );
}

interface HeroReplayButtonProps {
  isShown: boolean;
  onReplay: () => void;
}

/** A hero scene's replay button, drawn in the browser's address bar. */
export function HeroReplayButton({ isShown, onReplay }: HeroReplayButtonProps) {
  // outside a hero window there is no toolbar, and so no button
  const slot = useContext(HeroReplayContext)?.slot;

  // the slot appears after the first render; until then, nothing
  return slot
    ? createPortal(
        <ReplayButton
          isShown={isShown}
          onReplay={onReplay}
          isDecorative
          // smaller than a step's, to fit the 26px bar, with a Safari-sized arrow
          className="size-[22px] [&>svg]:size-3"
        />,
        slot,
      )
    : null;
}

function useHeroReplayContext() {
  const context = useContext(HeroReplayContext);

  if (!context) {
    throw new Error(
      "[useHeroReplayContext] must be used inside <HeroReplayProvider>",
    );
  }

  return context;
}

interface HeroReplayContextValue {
  slot: HTMLElement | null;
  setSlot: (slot: HTMLElement | null) => void;
}

const HeroReplayContext = createContext<HeroReplayContextValue | null>(null);
