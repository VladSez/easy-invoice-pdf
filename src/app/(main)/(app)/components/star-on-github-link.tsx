import { ButtonIce } from "@/app/(main)/(app)/components/snow/button-ice";
import { useSnow } from "@/app/(main)/(app)/components/snow/use-snow";
import { GithubIcon } from "@/components/etc/github-logo";
import { GITHUB_URL } from "@/config";
import { cn } from "@/lib/utils";

/** The header's link to the repository, a block of ice while it snows. */
export function StarOnGithubLink() {
  const isFrozen = useSnow() === "on";

  return (
    // the glow is wider than the pill, the icicles hang below it
    <div className={cn("relative", isFrozen ? "" : "overflow-hidden")}>
      <a
        href={GITHUB_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "group relative isolate flex items-center gap-1.5 overflow-visible rounded-full border px-3 py-1 text-xs shadow-sm transition-[colors,transform,border-color] duration-200 active:scale-[0.96]",
          isFrozen
            ? "border-sky-300 bg-gradient-to-b from-sky-50 to-sky-200 hover:border-sky-400 hover:to-sky-100"
            : "border-slate-200 bg-white hover:border-slate-400/50 hover:bg-slate-50 hover:text-black",
        )}
      >
        {isFrozen ? (
          <ButtonIce />
        ) : (
          <div className="border-glow-mask z-10" aria-hidden="true">
            <div className="border-glow-shine animate-rotate-shine" />
          </div>
        )}
        <GithubIcon
          className={cn(
            "size-4 transition-[transform,fill] duration-200 group-hover:scale-105",
            isFrozen
              ? "group-hover:fill-blue-700"
              : "group-hover:fill-blue-600",
          )}
        />
        <span
          className={cn(
            "transition-colors duration-200",
            isFrozen
              ? "group-hover:text-blue-700"
              : "group-hover:text-blue-600",
          )}
        >
          Star on GitHub
        </span>
      </a>
    </div>
  );
}
