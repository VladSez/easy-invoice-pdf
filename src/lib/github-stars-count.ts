/**
 * The GitHub repository's star count, read once per build in `next.config.mjs` and
 * inlined as `process.env.GITHUB_STARS_COUNT`.
 *
 * It is deliberately not fetched while rendering: a `fetch` with a `revalidate` anywhere in
 * a route's tree turns the whole route into time-based ISR, and every page shows the count.
 * The count therefore refreshes with each deployment. The invoice editor and the about
 * pages show a count refreshed daily instead (`fetchDailyGithubStarsCount`), which falls
 * back to this one.
 *
 * Returns 0 when the build could not reach GitHub; callers leave a zero count out.
 */
export function getGithubStarsCount(): number {
  const count = Number(process.env.GITHUB_STARS_COUNT);

  return Number.isFinite(count) && count > 0 ? count : 0;
}
