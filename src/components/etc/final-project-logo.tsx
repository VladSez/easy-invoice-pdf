import type { StaticImageData } from "next/image";

import { cn } from "@/lib/utils";

import logoSvg from "./final-project-logo.svg";

// Next types `*.svg` imports as `any` (to leave room for SVGR); without a loader it is a
// static image like any other.
const logo = logoSvg as StaticImageData;

/**
 * The logo is a static file rather than inline SVG: its path is ~21 KB, and inlined it was
 * repeated in the HTML for every place it shows (three times on a landing page) and again in
 * the RSC payload. As an `<img>` it is fetched once from a content-hashed, immutably cached
 * URL. The path was simplified with SVGO, rounding only the path data to one decimal place
 * (the gradient keeps its exact stops); `final-project-logo.svg` is the result.
 */
export function FinalProjectLogo({ className }: { className?: string }) {
  return (
    <img
      src={logo.src}
      width={logo.width}
      height={logo.height}
      alt="EasyInvoicePDF project logo"
      className={cn("size-7 shrink-0 object-contain md:size-8", className)}
    />
  );
}
