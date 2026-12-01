import { FileText, Lock, Wifi } from "lucide-react";

import {
  SceneActionButtons,
  SceneToast,
  SceneToastProvider,
} from "@/app/(main)/(seo-landings)/components/seo-story-scene-actions";
import { FinalProjectLogo } from "@/components/etc/final-project-logo";

import type { SeoLandingSlug } from "../../seo-landing-definitions";
import { HeroReplayProvider, HeroReplaySlot } from "./motion/hero-replay";
import {
  STORY_HERO_SCENES,
  type SeoStoryHeroScene,
} from "./story-art-registry";

interface HeroAppSceneProps {
  /** Where the toast's "Open app" link goes. */
  appHref: string;
  /** The landing the scene is on, sent with that link's click event. */
  slug: SeoLandingSlug;
  /** What fills the app window under its header; see `StoryArtModule.heroScenes`. */
  scene: SeoStoryHeroScene;
}

/**
 * The hero's picture: the generator open in a browser window on a desktop, drawn in
 * HTML. The app's header and its two buttons are shared; what fills the window under
 * them is the landing's own `scene`, drawn after the real app's layout and wording. The
 * browser chrome, the menu bar and the toast around it only set the scene; the address
 * bar's right end holds the scene's replay button, where Safari puts its reload button.
 *
 * On a phone most of the chrome drops away, and a scene should leave out whatever does
 * not fit there (the default one leaves the PDF on its own, as the app itself does).
 */
export function HeroAppScene({ appHref, slug, scene }: HeroAppSceneProps) {
  const Scene = STORY_HERO_SCENES[scene];

  return (
    <SceneToastProvider>
      <HeroReplayProvider>
        <figure className="relative m-0 overflow-hidden rounded-2xl bg-[#eeeeec] shadow-[inset_0_0_0_1px_rgba(0,0,0,.06)]">
          {/* the drawing itself is hidden from screen readers piece by piece, so that its
          two buttons, which do respond, stay reachable */}
          <figcaption className="sr-only">
            A drawing of the invoice generator and the PDF it makes.
          </figcaption>
          <div
            aria-hidden="true"
            className="flex h-[30px] items-center gap-[18px] bg-white/70 px-[22px] text-[13px] text-neutral-900 shadow-[inset_0_-1px_0_rgba(0,0,0,.06)]"
          >
            <FinalProjectLogo className="size-3.5 md:size-3.5" />
            <b>EasyInvoicePDF</b>
            {MENU_ITEMS.map((item) => {
              return (
                <span key={item} className="hidden md:inline">
                  {item}
                </span>
              );
            })}
            <span className="ml-auto flex items-center gap-3.5">
              <span className="hidden items-center gap-1.5 md:inline-flex">
                <FileText className="size-[13px]" strokeWidth={2} />
                Invoice due Friday
              </span>
              <Wifi className="size-4" strokeWidth={2.2} />
            </span>
          </div>

          <div className="flex justify-center px-3 pb-7 pt-6 md:px-12 md:pb-16 md:pt-14">
            <div className="w-full max-w-[960px] overflow-hidden rounded-[14px] bg-neutral-50 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08),0_40px_80px_-40px_rgba(0,0,0,.35)]">
              {/* the same side padding as the app below, so the traffic lights line up
              with its logo and the replay button with its Download PDF */}
              <div
                className="flex h-11 items-center gap-3 px-3 md:px-5"
                aria-hidden="true"
              >
                <span className="flex gap-2">
                  <span className="size-3 rounded-full bg-[#ff5f57]" />
                  <span className="size-3 rounded-full bg-[#febc2e]" />
                  <span className="size-3 rounded-full bg-[#28c840]" />
                </span>
                {/* padded on both sides alike, so the address stays centred beside the
                  reload-style replay button at its right end, as Safari draws one */}
                <span className="relative mx-auto flex h-[26px] w-3/5 max-w-[380px] items-center justify-center gap-1.5 rounded-lg bg-black/5 px-7 text-xs text-neutral-800">
                  <Lock className="size-[11px]" strokeWidth={2.2} />
                  easyinvoicepdf.com
                  <HeroReplaySlot />
                </span>
                <span className="w-[52px]" />
              </div>

              <div className="bg-white px-3 pt-4 shadow-[inset_0_1px_0_rgba(0,0,0,.06)] md:h-[470px] md:overflow-hidden md:px-5 md:pt-[18px]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2" aria-hidden="true">
                    <FinalProjectLogo className="h-7 w-[27px] md:h-7 md:w-[27px]" />
                    <div className="leading-[1.15]">
                      <div className="text-lg font-bold text-slate-800">
                        EasyInvoicePDF
                      </div>
                      <div className="hidden text-[11px] text-slate-700 sm:block">
                        Free &amp; Open-Source Invoice Generator
                      </div>
                    </div>
                  </div>
                  <SceneActionButtons />
                </div>

                {/* sample data: kept out of search snippets, like the step drawings */}
                <div aria-hidden="true" data-nosnippet>
                  <Scene />
                </div>
              </div>
            </div>
          </div>

          <SceneToast appHref={appHref} slug={slug} />
        </figure>
      </HeroReplayProvider>
    </SceneToastProvider>
  );
}

const MENU_ITEMS = ["File", "Edit", "View", "Window"] as const;
