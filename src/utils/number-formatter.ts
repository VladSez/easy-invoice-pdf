/**
 * Formatter for GitHub star counts using compact notation.
 * Converts numbers to abbreviated format (e.g., 1500 -> "1.5K").
 *
 * @example
 * githubStarCountFormatter.format(1012); // "1K"
 * githubStarCountFormatter.format(1050); // "1.1K"
 * githubStarCountFormatter.format(1500); // "1.5K"
 * githubStarCountFormatter.format(2350); // "2.4K"
 * githubStarCountFormatter.format(1000000); // "1M"
 */
export const githubStarCountFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  compactDisplay: "short",
  maximumFractionDigits: 1,
});

/**
 * The star count as every badge and button shows it: `"1.1k"`, or `""` when the count is
 * unknown (0), which callers leave out.
 *
 * Server components format the count and pass only this string to client components. The
 * exact number would land in the RSC payload, so every new star would change the page and
 * cost a fresh ISR write, even though the visible "1.1k" only moves every ~100 stars.
 */
export function formatGithubStarCount(count: number): string {
  return count > 0 ? githubStarCountFormatter.format(count).toLowerCase() : "";
}
