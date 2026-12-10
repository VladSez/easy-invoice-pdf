"use client";

import { Copy, FileText } from "lucide-react";
import { toast } from "sonner";

import { trackEvent } from "@/lib/analytics/track-event";
import { cn } from "@/lib/utils";

import { OPEN_SOURCE_INVOICING_MARKDOWN_PATH } from "./build-open-source-invoicing-markdown";

/**
 * "Copy as Markdown" and ".md" beside the byline. Copy fetches the article's Markdown copy
 * and puts it on the clipboard; if the clipboard refuses, it opens the file instead, so the
 * reader can still take the text. The `.md` link opens the same file.
 */
export function ArticleActions() {
  return (
    <div className="flex gap-2">
      <button
        type="button"
        className={ACTION}
        onClick={() => {
          trackEvent({
            event: "article_markdown_click",
            data: { action: "copy" },
          });
          void copyMarkdown();
        }}
      >
        <Copy aria-hidden="true" className="size-[15px]" strokeWidth={1.8} />
        Copy as Markdown
      </button>
      <a
        href={OPEN_SOURCE_INVOICING_MARKDOWN_PATH}
        className={ACTION}
        onClick={() => {
          trackEvent({
            event: "article_markdown_click",
            data: { action: "open" },
          });
        }}
      >
        <FileText
          aria-hidden="true"
          className="size-[15px]"
          strokeWidth={1.8}
        />
        <span>
          .md<span className="sr-only"> (the article as Markdown)</span>
        </span>
      </a>
    </div>
  );
}

/**
 * Hands the clipboard a promise of the text where the browser allows it (Safari drops the
 * user gesture across an `await`, so the fetch has to happen inside the clipboard write).
 */
async function copyMarkdown() {
  const text = fetch(OPEN_SOURCE_INVOICING_MARKDOWN_PATH).then((response) => {
    if (!response.ok) {
      throw new Error(`[copyMarkdown] ${response.status}`);
    }

    return response.text();
  });

  try {
    if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
      await navigator.clipboard.writeText(await text);
    } else {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": text.then((value) => {
            return new Blob([value], { type: "text/plain" });
          }),
        }),
      ]);
    }

    toast.success("Article copied as Markdown");
  } catch (error) {
    console.error("[copyMarkdown]", error);
    window.location.href = OPEN_SOURCE_INVOICING_MARKDOWN_PATH;
  }
}

/** A quiet pill: a hairline ring, filled on a mouse hover, a touch smaller while pressed. */
const ACTION = cn(
  "inline-flex h-[34px] items-center gap-[7px] rounded-full px-[13px] text-[13.5px] font-medium text-neutral-700 ring-1 ring-inset ring-neutral-200",
  "transition-[background-color,color,transform] duration-150 ease-out",
  "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-neutral-50 [@media(hover:hover)_and_(pointer:fine)]:hover:text-neutral-950",
  "active:scale-[0.97]",
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900",
);
