import type { StaticImageData } from "next/image";

import { cn } from "@/lib/utils";

import logoSvg from "./project-logo.svg";

// Next types `*.svg` imports as `any` (to leave room for SVGR); without a loader it is a
// static image like any other.
const logo = logoSvg as StaticImageData;

/**
 * A static file rather than inline SVG, for the same reason as `FinalProjectLogo`: inlined,
 * its 58 KB path was repeated in the HTML for every place it shows and again in the RSC
 * payload, which made it about half of every prerendered page (and of every cache entry
 * Vercel stores for it). As an `<img>` it is fetched once from a content-hashed, immutably
 * cached URL.
 *
 * `project-logo.svg` is the old path with collinear points dropped (Ramer-Douglas-Peucker,
 * tolerance 0.01 of the 46x40 viewBox, well under a pixel at any size it is shown) and
 * coordinates rounded to two decimals: 7 KB instead of 58 KB.
 */
export function ProjectLogo({ className }: { className?: string }) {
  return (
    <img
      src={logo.src}
      width={logo.width}
      height={logo.height}
      alt="Project logo"
      className={cn("shrink-0 object-contain", className)}
    />
  );
}
