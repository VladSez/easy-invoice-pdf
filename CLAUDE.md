# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

EasyInvoicePDF — a free, browser-only invoice generator (Next.js App Router). Invoice data never leaves the browser: it lives in React state, is persisted to `localStorage`, and is rendered to PDF client-side with `@react-pdf/renderer`. The only server-side PDF path is the private `/api/generate-invoice` route the author uses for their own monthly invoice.

Package manager is **pnpm** (pinned via corepack). `save-exact=true` and a 5-day `minimum-release-age` are set in `.npmrc`, so add dependencies with exact versions.

## Working agreements

**You may commit, open PRs and merge them.** Work on a branch, never directly on `main`:

- Stage only the files the task changed (no `git add -A` over a tree that holds someone else's work), and write Conventional Commit messages.
- Commits fire the husky pre-commit hook (see [Commands](#commands)), which can take a minute and rewrites files via `oxfmt`. Let it run; never skip it with `--no-verify`.
- Before every push, run `pnpm format:check`, `pnpm lint`, `pnpm type-check`, `pnpm knip` and `pnpm vitest --run`, and check that `git status` is clean after the commit: anything still staged or modified there didn't make it into what you're pushing.
- Open or update every PR with the `pr-description` skill (`.claude/skills/pr-description/`), against `main`. It writes the title and body in the house style (summary, screenshots and a clip of the change, a diagram, and a collapsed block of risks and the technical overview) and attaches the media through `gh`.
- Once a PR is open, put its number at the end of the session's title, e.g. `Switch PDF columns from any item (#395)`, so the session is easy to find from the PR. Keep the rest of the title; if the session opens another PR, add that number too (`(#395, #398)`).
- Merge only when every check is green, with a squash merge (the only method the repo allows). Never force-push and never rewrite pushed history.
- Leave staging you did not cause alone: don't `git reset` or unstage files to tidy up.

**Start from the latest `origin/main`.** At the start of every session and every new worktree, run `git fetch origin` and check how far behind you are (`git rev-list --count HEAD..origin/main`) before reading or changing code. Branch new work from `origin/main`, never from a local `main`, which often lags. If you resume a branch that is behind, bring it up to date with `git merge origin/main` (commit or set aside local work first); never rebase a branch you have pushed. Check the main checkout too: Claude Code loads project skills from it, not from the worktree, so a stale main checkout hides newly added skills (that's why `/prototype` was missing on 2026-12-01). Fast-forward it with `git -C <main checkout> merge --ff-only origin/main` only when it is on `main` (`git -C <main checkout> branch --show-current`) and has no local changes; otherwise tell the user instead of touching it, since the merge would move whatever branch is checked out there.

**Summarize what you did in simple terms.** When you finish a feature or fix a bug (anything beyond a minor tweak), end with a short plain-language summary: what changed from the user's point of view, and why. Skip the jargon and file-by-file detail; those can follow the summary if they matter.

**Clean up after a merge.** Once a PR opened from a worktree session is merged, delete that worktree and archive the session. Stop any dev server the session started first, and land any lasting change (like this file) through a commit, because the worktree goes with the session.

**Do the heavy work on a VM.** Offload as much as you can to a ComputeSDK sandbox: installs, unit tests, lint, type-check, knip, builds, the dev server, Playwright and screen captures. Edit files, run git and open PRs locally. This is the standing choice for this repo, so don't ask "local or VM?" each session.

- **Create one per session**, after checking the price with `--dry-run`: `compute sandboxes create --provider uno --size 2xlarge --timeout-ms 43200000 --label <task>` (16 vCPU, 32 GB, about $0.15 an hour). Run `compute sandboxes list` first, and reuse one this session already started.
- **Copy the working tree, never secrets.** First read the untracked files (`git ls-files -o --exclude-standard`): git's ignore rules leave out `.env.local`, but not a secret file nobody ignored, so exclude any you find. Then pack `git ls-files -z -co --exclude-standard | perl -0ne 'chomp; print "$_\0" if -e || -l'` (the filter drops files deleted but not yet staged, which `tar` would fail on) and send it with `compute sandboxes cp <archive> :<folder>`, which puts the archive inside that folder.
- **Match the local tree before every check.** Unpacking over the old copy keeps files you deleted locally, and a check can pass because of them. Empty the VM's source folder first, keeping only `node_modules` and `.env.local`, then unpack and run `pnpm install --frozen-lockfile`, which is quick when nothing changed and picks up a new lockfile, override or patch when something did.
- **Give it a placeholder environment.** `src/env.ts` is validated by `lint` and `type-check` too, not only by a server or a build. Run those two with `SKIP_ENV_VALIDATION=true`, as CI does. For a server or a build, write a `.env.local` on the VM with a made-up value for every key in `.env.example`, in the format `src/env.ts` expects: `test@example.com` for the email keys, and 32 to 256 letters, digits, `_` or `-` for `TELEGRAM_WEBHOOK_SECRET`.
- **Run independent checks at the same time** (`compute exec '<command>'`); 16 cores handle them all at once.
- **What stays local:** the pre-commit hook, and the PDF snapshot tests, whose reference images were made on macOS. If the VM can't be created or reached, run the checks locally and say so.
- **Destroy it when the work is done** (`compute sandboxes destroy <id>`), but only the one this session created. Ask before destroying any other.

**Follow the repo's own guidelines and skills.** Before writing code, load what applies:

- `.cursor/rules/*.mdc` — always-on coding, error-handling and testing conventions (summarized under [Conventions](#conventions), but read the source when in doubt).
- `.cursor/skills/trigger-*` — Trigger.dev playbooks (`trigger-authoring-tasks`, `trigger-getting-started`, `trigger-authoring-chat-agent`, `trigger-cost-savings`); required reading before touching anything in `src/trigger/` or `trigger.config.ts`.
- `.agents/skills/` — task-scoped playbooks, vendored by the `skills-lock.json` sync tool. The ones that come up most here: `vercel-react-best-practices` and `vercel-composition-patterns` (React/Next work), `frontend-design`, `make-interfaces-feel-better`, `emil-design-eng` and `web-design-guidelines` (UI), `changelog-maintenance` (changelog entries), `writing-guidelines` (docs and prose), the `seo-*` skills (landing pages and metadata).
- `.claude/skills/llm-ui-smells/` — **required on every UI change** (layout, components, copy, dialogs, toasts, landing pages). Build with it in mind, then, before calling the work done, have a separate agent review the diff against it with fresh eyes (the skill's "Fresh-eyes review" says how) and record the result in the PR body's **UI smells review** list. What it targets: no monospace eyebrows, no prompt or stack details leaking into copy, no badges for permanent states, no purple/aurora gradients, no card-in-card, no emoji icons, no hype copy.

Claude Code only discovers skills under `.claude/skills/`, so both directories are symlinked into it — that is what makes them invocable by name with the Skill tool. Re-run this after the sync tool adds a skill (idempotent; the CLI follows symlinked skill dirs):

```bash
mkdir -p .claude/skills && for src in .agents/skills .cursor/skills; do for d in "$src"/*/; do s=$(basename "$d"); [ -f "$d/SKILL.md" ] && ln -sfn "../../$src/$s" ".claude/skills/$s"; done; done
```

## Commands

```bash
pnpm dev                      # next dev (Turbopack), port 3000, writes to .next/dev
pnpm build                    # next build (Turbopack); writes to .next, separate from .next/dev
pnpm type-check               # next typegen + tsc --noEmit (TypeScript 7 native tsc)
pnpm type-check:fast          # oxlint --type-check (faster, tsgolint)
pnpm lint                     # oxlint --type-aware (replaces eslint)
pnpm format                   # oxfmt (replaces prettier)
pnpm knip                     # unused files/exports/deps
pnpm vitest --run             # unit tests, dir is ./src
pnpm e2e                      # Playwright, needs a server on BASE_URL (default localhost:3000)
```

Single tests:

```bash
pnpm vitest --run src/utils/__tests__/url-compression.test.ts -t "round trips"
```

```bash
pnpm e2e e2e/invoice-form.test.ts --project="Desktop Chrome" -g "adds an item"
```

**Run as few e2e tests as possible.** The full suite is slow (CI budgets 85 minutes across four browser projects) and most of that time is spent generating and rasterizing PDFs. Always narrow to the file you touched, and add `--project="Desktop Chrome"` plus `-g "<test name>"` on top of it. Run the whole suite only when a change is broad enough to warrant it, or when the user asks.

The pre-commit hook (`.husky/pre-commit` → `lint-staged.config.js`) runs `format`, `type-check` and `vitest --run` on _any_ staged change, plus `zizmor` when a workflow changes, so keep all of those green. `lint` and `knip` run in CI instead (and in the pre-push checks above). It must stay a **pre-commit** hook: git reads the index again only after pre-commit, so files `oxfmt` rewrites in a later hook (such as `commit-msg`) are staged but left out of the commit.

Env vars come from `.env.local`, which may be encrypted with [dotenvx](https://dotenvx.com/) (check for `encrypted:` values; the private key then lives in the OS keychain or a gitignored `.env.keys`). The `dev`, `build`, `start`, `type-check` and `lint` scripts decrypt it through `pnpm with-env <cmd>` (`dotenvx run --strict`, which stops on a decryption failure), so use those and never bare `next ...`, which would read the raw `encrypted:` strings. If the file is encrypted, change values with `pnpm exec dotenvx set KEY value -f .env.local` rather than editing it, then restart `pnpm dev` — Next's env hot-reload re-reads the encrypted file, so new keys arrive as ciphertext and changed ones stay stale until restart. Don't put `NODE_ENV` in it — `dotenvx run` would inject it into `next dev`/`next start`.

`SKIP_ENV_VALIDATION=true` is only for `type-check`/`lint` in CI or on a VM — never set it for `next dev` or `next build`; `next.config.mjs` imports `src/env.ts` on purpose so a missing env var fails the build.

## Architecture

### Invoice data flow

`src/app/schema/index.ts` (~1450 lines) is the single source of truth: zod schemas plus every supported currency, language, date format and template, and the `localStorage` key constants. Everything downstream (form, PDF templates, share links, API route) derives its types from it.

1. `src/app/(main)/(app)/page.client.tsx` owns `invoiceDataState`. On mount it hydrates from `?data=` (shared link) or `localStorage`, validating with `invoiceSchema`.
2. `src/app/(main)/(app)/components/invoice-form/` is a `react-hook-form` form resolved against `invoiceSchema`. Changes are debounced (`DEBOUNCE_TIMEOUT = 500ms`) before being pushed up and written to `localStorage` — e2e helpers wait on this debounce.
3. `InvoicePdfInstanceProvider` (`src/app/(main)/(app)/contexts/invoice-pdf-instance-context.tsx`) renders the PDF **once** via `usePDF` and shares the blob/URL with the desktop preview, the mobile viewer and the download link. Do not add a second `usePDF`/`<PDFViewer>`/`<BlobProvider>` on the page — react-pdf's module-level listener registry makes every instance re-render on any commit (flicker + duplicate work).
4. Sharing: `src/utils/url-compression.ts` remaps long JSON keys to one-character keys, then `lz-string` encodes it into `?data=`. Adding a schema field means adding it to `INVOICE_KEY_COMPRESSION_MAP` (the map is type-checked against the schema keys).

Use `zodResolverForOutput` (`src/lib/zod-resolver-for-output.ts`) instead of `zodResolver` — form state is typed on the schema's _output_ type.

### PDF templates

Two templates under `src/app/(main)/(app)/components/invoice-templates/`: `invoice-pdf-default-template/` and `invoice-pdf-stripe-template/`, selected by `invoiceData.template`. A change to one usually needs the mirrored change in the other, plus new snapshots.

- Always import from `@react-pdf/renderer/lib/react-pdf.browser`, never `@react-pdf/renderer` (lint-enforced).
- Fonts are self-hosted and registered per template via `INVOICE_PDF_FONTS` in `src/config.ts`; `src` must stay an absolute URL.
- `@react-pdf/renderer` and `react-pdf` versions are pinned deliberately — see the memory notes and `pnpm-workspace.yaml` before touching them.

### fontkit patch (do not remove)

`patches/fontkit@2.0.4.patch` fixes dropped leading characters in generated PDFs (`"Cobrar de"` → `"obrar de"`). The version is baked into the patch filename, so **bumping fontkit silently drops the fix**. `patches/README.md` has the full root cause, and `src/app/(main)/(app)/components/invoice-templates/__tests__/fontkit-glyph-cache-patch.test.ts` fails if the patch is not actually applied to the resolved copy.

### i18n — two separate systems

- **UI/marketing copy**: `next-intl`, messages in `messages/*.json`, locale-prefixed routes under `src/app/[locale]/` (`src/proxy.ts`, the Next 16 `proxy` convention, matches only those). The locale matcher is a static literal — keep it in sync with `SUPPORTED_I18N_LOCALES` (the languages the site is translated into, a subset of `SUPPORTED_INVOICE_PDF_LANGUAGES`, which is the PDF's own list).
- **PDF content**: a hand-rolled catalog, `src/app/(main)/(app)/pdf-i18n-translations/pdf-translations.ts`, validated against `pdf-translations-schema.ts`. Some entries are functions (e.g. `vatAmount({ customTaxLabel })`) so tax labels can be customized per invoice.

`next.config.mjs` validates both — every `messages/*.json` against `src/app/schema/i18n-schema.ts` and the PDF catalog against its schema — and `process.exit(1)`s on failure, so a missing translation key breaks `dev` and `build`.

### Routing groups

There are **two root layouts**, both rendering the shared `<html>`/`<body>` shell from `src/app/(components)/root-document.tsx` (navigating between them is a full page load):

- `src/app/(main)/` — root layout for the unprefixed, English-only routes. `(app)/` is the invoice generator itself, served at `/`; `(seo-landings)/` are data-driven landing pages (content in `seo-landing-definitions.ts`, pages built by `seo-landing-route.tsx` — add a slug to `SEO_LANDING_SLUGS` plus a directory, don't hand-write the page); `changelog/` renders MDX posts from `content/` via `@next/mdx`; plus `founder/`, `how-it-works/`, `tos/` and `not-found.tsx`.
- `src/app/[locale]/` — root layout for the localized `/about` page and catch-all. Because nothing sits above it, `locale` is a **root param**: `src/i18n/request.ts` reads it with `next/root-params`, so components use `useLocale()`/`getLocale()` and never `setRequestLocale()` or `params.locale`. Unknown locales fall back to the default in `request.ts`; `about/layout.tsx` turns them into a 404 (`dynamicParams = false` there, plus `getValidatedLocale`). The about page is prerendered per locale by `generateStaticParams` in the `[locale]` layout.
- `src/app/api/generate-invoice/` — Bearer-token + Upstash rate-limited route that renders a PDF server-side, emails it (Resend) and uploads it to Google Drive. Scheduled by the Trigger.dev task in `src/trigger/monthly-recurring-invoice.ts`.

### Static rendering and the Vercel bill

Every page is prerendered at build time and served from the CDN. The only time-based ISR is a 24-hour window on the invoice editor (`/`, `/stripe-template`) and the `/[locale]/about` pages, for the GitHub star count (`fetchDailyGithubStarsCount`); in the `pnpm build` route table no other route may show a `Revalidate` value. Keep it that way, since ISR writes and regeneration renders are billed per page:

- **No `fetch` with `next.revalidate` (or `export const revalidate`) in a page's tree.** Next.js gives a route the lowest revalidate anywhere in it, so one such fetch in a shared component puts every page that renders it on a timer. Data a page needs at build time is read in `next.config.mjs` and inlined, like the GitHub star count (`src/lib/github-stars-count.ts`).
- **An ISR page only gets a new write when its output changes**, so pass client components the value as shown, not the raw data: the star count goes over as `"1.1k"` (`formatGithubStarCount`), which changes every ~100 stars, not with every star.
- **No request-bound APIs** (`headers()`, `cookies()`, `searchParams`) in layouts or pages; read the URL on the client instead.
- **Dynamic routes with a finite set of params** set `dynamicParams = false`, so an unknown param is a plain 404, not an on-demand render.
- **Keep large markup out of the HTML and RSC payload.** Each prerendered page is stored twice (HTML and RSC) and every inline SVG is repeated in both; logos and other large static art go through `<img>` (see `final-project-logo.tsx`, `project-logo.tsx`).

### Layering of overlays

Dialogs sit at `z-[101]`, alert dialogs at `z-[200]` and tooltips at `z-[300]` (`src/components/ui/`). When you put a tooltip, popover or dropdown inside a dialog, or a dialog inside another overlay, open it in the browser and check that it shows above the dialog, not under its backdrop. Popovers and dropdowns default to `z-50`, so inside a dialog they need a higher `z-` class (see `pdf-label-menu.tsx`). Fix the layer in the shared component when every use of it is affected, rather than overriding it at each call site.

### Overflow: long text and small screens

Any UI change, on any page (the editor, dialogs, popovers, toasts, the landing and SEO pages, about, changelog), is checked for overflow before it's called done. Two things push layouts past their edges here:

- **Long text.** Users type labels up to 70 characters (the tax label 50), often as one unbroken word, and the tax label flows into titles, row names and suggestions. The site is translated into 13 languages, and German, Dutch or Polish copy runs much longer than English.
- **Narrow screens.** Phones from 320px wide, and the editor's own narrow column on desktop.

How to check:

- **Open every page or component you touched at 320px, 375px, 768px and 1280px** (`resize_window` in the browser pane). Dialogs and popovers can differ by width: the rename menus are a dialog on phones and a popover on desktop.
- **Use the worst-case content.** In the editor, fill every field the change shows to its schema maximum (the `.max()` in `src/app/schema/index.ts`) with no spaces, e.g. `"W".repeat(70)`, by seeding `EASY_INVOICE_PDF_DATA` in `localStorage` and reloading at a URL without `?data=` (a share link there wins over `localStorage`, so you'd test the shared invoice instead); if the form shows the defaults, the data failed validation (the console says `Failed to load saved invoice data`), so fix the value over its limit. On translated pages, check the longest locale as well as English (`/de/about`, for instance).
- **Measure, don't eyeball.** The page must not scroll sideways (`document.documentElement.scrollWidth <= innerWidth`); each dialog, popover, card and table must have `scrollWidth === clientWidth` with no child sticking out past its edges; a popover must end inside the viewport with its buttons reachable; buttons and nav links must not wrap into broken shapes or get clipped. Ignore what's meant to sit off screen, such as marquees and decorative glows.
- **Typical fixes:** `min-w-0` plus `[overflow-wrap:anywhere]` on text in a flex or grid cell, `min-h-*` instead of a fixed `h-*` on anything that holds text, `flex-wrap` on rows of buttons, and `max-h-[var(--radix-popover-content-available-height)] overflow-y-auto` on popovers. In the PDF, give a cell holding a typed label `hyphenationCallback={hyphenateCellWord}`.
- **Then check the normal case still looks the same**, with real content at desktop width.

Back up the user's saved invoice before seeding test data, and restore it afterwards: stop editing, wait out the form's 500ms save debounce, then write the backup and reload (without `?data=`) in the same step. Otherwise the test invoice still open in the form can save over the restored one.

## Testing

- Unit tests (vitest) live in `__tests__/` folders next to the code, `dir: ./src`. Node is the default environment; DOM tests opt in with a `// @vitest-environment happy-dom` first line.
- E2E (Playwright) is in `e2e/`. There is **no `webServer`** — start `pnpm dev` (or point `BASE_URL` at a deployment) first.
- PDF assertions download the file and rasterize it with `pdfjs-dist` (`e2e/utils/render-pdf-on-canvas.ts`, `e2e/utils/pdf-download.ts`); snapshots are compared only on the Desktop Chrome project and were generated on macOS, which is why CI uses `macos-14`. Timezone is forced to `Europe/Warsaw` everywhere.
- If e2e is flaky locally, use `pnpm e2e:not-flaky` (2 workers).
- Prefer a unit test over an e2e test whenever the behaviour can be covered in `src/` — e2e runs are expensive, see [Commands](#commands).
- Writing or changing an e2e test: `e2e/CLAUDE.md` has the import and per-project tag rules.

## Screen atlas

`scripts/page-atlas/` captures every screen, state and user flow of `/`, `/stripe-template` and `/[locale]/about` at desktop and phone width with Playwright. It is local-first: `pnpm atlas` captures (starting `pnpm dev` if needed) and `pnpm atlas:view` opens the result on http://localhost:6007. A shared copy is published as a private artifact, https://claude.ai/artifact/3RSwfQhmcoDq7aZVSreHak.

**Keep it current.** When a task changes what those routes show (layout, copy, a dialog, a toast, a state added or removed), run the `update-screen-atlas` skill as the task's last step: update `scripts/page-atlas/atlas-model.ts` for new or removed states, recapture the affected flows, and republish the shared copy. **Ask the user before any recapture**, naming the flows it would capture (or that it is the full capture, about 3 minutes), and capture only on their yes. Updating the model and the capture specs needs no asking. Skip it for changes nobody can see (types, tests, server-only code, the PDF templates' internals with no visible effect).

**New UI gets its own states and flow.** Recapturing the existing flows only refreshes screens the atlas already has. When a change adds something a user can reach (a card, a pill that opens a form, a dialog, a mode such as tap-to-sign, a new column in the PDF), add its states to `APP_STATES`, add a flow for how they're reached (or a branch in an existing one), and capture them in a spec. Ask "which new screens does this add?" before recapturing, not after.

## Conventions

From `.cursor/rules/` (all apply here):

- TypeScript everywhere; prefer interfaces over type aliases; no enums (`as const` objects); no classes.
- Named exports for components; lowercase-dashed directory names; file order: exported component, subcomponents, helpers, static content, types.
- Prefer ternaries over `&&` in JSX. Minimize `use client`, `useEffect`, `setState` — but note the app shell is inherently client-heavy because the PDF renders in the browser.
- Model expected errors as return values, use guard clauses, zod for all validation.
- `console.log` is lint-banned (`console.error/info/warn` allowed); `process`/`node:process` imports are banned — use `@/env`.
- Reference material and known upstream bugs are collected in `KNOWLEDGE-BASE.md`.

Beyond `.cursor/rules/`:

- **Take a single object argument once there are three or more parameters.** Any function with more than two parameters destructures an object:

  ```ts
  // yes
  formatDateWithLocale({ date, selectedDateFormat, language });
  // no
  formatDateWithLocale(date, selectedDateFormat, language);
  ```

  Call sites say what each value means without opening the signature, two same-typed parameters can't be swapped by accident, and adding a parameter doesn't touch every caller. Type the object as a named `interface` above the function and document each field with a doc comment on the property rather than `@param` tags — see `src/app/(main)/(app)/utils/format-date-with-locale.ts`. One or two positional parameters are fine.
