---
name: llm-ui-smells
description: Catch and cut the visual and copy habits that make UI look machine-made — monospace eyebrows, prompt context leaking into copy, pulsing badges and fake telemetry, purple/aurora gradients, card-in-card layouts, emoji icons, hype copy, and the "tasteful AI" cream-and-serif over-correction. Apply it to every UI change in EasyInvoicePDF (the generator, landing pages, about, changelog, dialogs, toasts, empty states) before calling the work done, and whenever the user asks to review UI for slop, polish copy, or says something "looks AI-generated".
user-invocable: true
---

# LLM UI smells

Source: [LLM UI Smells & How to Avoid Them](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb).

Film has a rule against the unmotivated camera move: a pan follows something that matters to the story, or it is the director showing off. UI flourish works the same way. It exists to **orient the person, communicate state, or cut friction**. Anything else is noise, however modern it looks.

The one-line test for every element you add:

> If a design choice only exists to announce that its maker knew how to make it, delete it.

## When to run it

- **While building** any change to what a person sees: layout, components, copy, empty and error states, toasts, dialogs, landing pages.
- **Before finishing**, as a [fresh-eyes review](#fresh-eyes-review) of the diff by a separate agent. Fix what it confirms, then [report](#reporting) it.
- **On request**: "does this look AI-made", "de-slop this", "review the copy".

Skip it for changes nobody can see: types, tests, server-only code, tooling.

It sits alongside the other UI skills, not in place of them: `better-ui`, `make-interfaces-feel-better` and `emil-design-eng` say how to do a detail well; this skill says whether the detail should exist at all. For prose (docs, changelog, PR bodies) `writing-guidelines` covers the same ground for writing. (`unslop` does too, but only the user can run it, as `/unslop`.)

## Why models produce slop

Knowing the cause makes the smell easier to spot in your own output.

1. **Convergence on the average.** Left unconstrained, choices drift to the mean of every Tailwind tutorial and Dribbble shot: indigo gradients, rounded cards, three-column feature grids.
2. **Rewarded flamboyance.** Hasty raters favour output that _looks_ high-effort at a glance, so badges, glows and hype copy got reinforced over quiet function.
3. **Context leakage.** Instructions given to the model bleed onto the canvas. "Make it run client-side" becomes a header reading _"100% client-side WebAssembly processing"_.

## The smells

### 1. Monospace eyebrows and tactical furniture

Tiny uppercase, letter-spaced, monospace labels stamped above headings: `01 — OVERVIEW // ACTIVE`, `// SYSTEM STATUS: OPTIMAL`.

**Fix:** delete the eyebrow. If `Invoice items` says what the section is, `// 02 — LINE ITEMS MODULE` adds nothing. Monospace is for real machine output: IDs, invoice numbers, code.

### 2. Context leakage in copy

The UI explains its build, architecture or brief to someone who never asked:

- _"Built with Next.js and react-pdf."_
- _"Real services, no mocks."_
- _"Your upload is in the queue."_ — the server's state, not the person's.
- `[Save 3 contacts as known people]` — a database field (`relation: known`) turned into a label.

**Fix:** read every string as the person using the screen. Does it talk about _their_ task? If it describes our stack, our data model or what the prompt asked for, rewrite or delete.

**Project note:** "your invoice data never leaves your browser" is _not_ leakage here. Privacy is a reason people choose EasyInvoicePDF, so saying it on the landing and about pages is motivated. It becomes leakage when repeated on every panel, or phrased in implementation terms (`localStorage`, `client-side rendering`, `react-pdf`).

### 3. Pulsing badges and fake telemetry

Green radar dots, `LIVE`, `SYNCED`, `ACTIVE`, `VERIFIED`, `SYSTEM READY` on things that are always in that state.

**Fix:** badges mark **exceptional or changing** state (`Error`, `Out of date`, `Generating…`). A normal, permanent state gets no badge. Animate a badge only while a real background process is in flight (PDF regeneration, a download), and stop when it ends.

### 4. Purple and aurora monoculture

Unprompted `#6366f1`/`#8b5cf6` primary buttons, 135° gradients, blurry gradient blobs behind content.

**Fix:** stay on the palette the app already uses, Tailwind's defaults: `slate` for neutrals (by far the most used; `gray`/`neutral` appear in older code), `blue-600` as the one accent, `red`/`amber`/`emerald` only for error, warning and success states. There are no colour tokens in `src/app/globals.css`, so match neighbouring components rather than inventing hex values. Never use a gradient where a flat solid colour does the job.

### 5. Fingernail cards and card inception

Cards with a coloured tab or notch on the top edge; cards inside cards inside an `auto-fit` grid; every block wrapped in `border rounded-xl p-4 shadow-sm`.

**Fix:** separate content with spacing, a divider, or type scale before reaching for a container. Give the primary workspace (the form, the PDF preview) the room and keep secondary detail compact. A card is earned when the group is a real unit the person acts on.

### 6. Emoji and icon over-decoration

`🚀 Fast`, `✨ Smart templates`, `💡 Pro tip`.

**Fix:** no emoji in controls, headings or nav. Icons come from `lucide-react` (the project's set), one weight, and only where the icon makes the action quicker to recognise — not to add colour to a heading.

### 7. Performative copy

- Verbs: _elevate, supercharge, unleash, streamline, empower, unlock, transform, seamless, intuitive._
- Formulas: _"It's not just an invoice — it's your brand."_
- A sign-in or empty state with several slogans stacked.
- A hint beside a button that repeats the button: `[Add item]` _"Click to add a new item to your invoice."_
- A disabled button labelled with an instruction: `[Select a template to continue]`.

**Fix:** literal, plain, short.

| Slop                                                  | Plain                                                                   |
| :---------------------------------------------------- | :---------------------------------------------------------------------- |
| _"Supercharge your billing with next-gen invoicing."_ | _"Create an invoice and download the PDF."_                             |
| _"Welcome back! ✨ Ready to get paid?"_               | _"Invoices"_ or nothing                                                 |
| `[Add item]` + a sentence explaining it               | `[Add item]`                                                            |
| Disabled `[Select a template to continue]`            | `[Continue]`, disabled, with the reason next to the field that needs it |

### 8. The second-order "tasteful AI" trap

Over-correcting away from purple into the indie-hacker look: oatmeal/cream background (`#FBF9F5`), Fraunces or Playfair paired with JetBrains Mono, terracotta or sage accents, `//` before headings.

**Fix:** match the medium and the job. An invoice tool should look like a calm, precise business document editor, not an apothecary catalogue.

## Checklist

Run this over every screen and string the change touches.

| Check          | Pass                                                                         | Red flag                                                             |
| :------------- | :--------------------------------------------------------------------------- | :------------------------------------------------------------------- |
| **Motivation** | Each animation, gradient, border and shadow communicates state or hierarchy. | "It looked too plain without it."                                    |
| **Eyebrows**   | Monospace and numbering only for real IDs, numbers, code.                    | `01 // OVERVIEW` above an H2.                                        |
| **Telemetry**  | Badges only for changing, exceptional or non-default state.                  | Pulsing dot on a static thing; `Verified` on our own logo.           |
| **Leakage**    | Copy is about the person's task.                                             | Stack names, field names, prompt wording on screen.                  |
| **Voice**      | Plain nouns and verbs.                                                       | Elevate, unleash, supercharge, seamless, intuitive, empower.         |
| **Containers** | Spacing and type do the structuring.                                         | Grid of identical bordered cards; cards in cards.                    |
| **Icons**      | `lucide-react`, one weight, functional.                                      | Emoji in headings, buttons or nav.                                   |
| **Palette**    | Slate neutrals, blue-600 accent, flat colour.                                | Indigo/violet gradient, aurora blobs, or cream + serif + terracotta. |

## Fresh-eyes review

The agent that built the UI is the worst judge of it: it already decided each choice looked right, and the habits this skill targets feel normal from the inside. So the final check runs in a separate agent that sees the change and this checklist, not the conversation that produced it.

1. **Capture the changed screens first** whenever the change is visual (layout, colour, containers, icons, motion), at desktop and phone width, from this checkout's dev server. Some smells (gradients, card nesting, density) show only when rendered. A copy-only change can go without.
2. Spawn one `general-purpose` agent with the `Agent` tool, with `model: "sonnet"`: a checklist review of a diff doesn't need the costliest model. Give it:
   - the list of UI files the change touched, and how to see the whole change, committed or not: `git diff origin/main` (the working tree against the base, so uncommitted edits to tracked files are included; `origin/main...HEAD` would miss them), plus **untracked files** (`git status --short`, lines starting `??`) read directly, since a new file is in no diff;
   - the path to this skill, with the instruction to read it and judge the change against [The smells](#the-smells) and the [checklist](#checklist);
   - the screenshot paths from step 1;
   - **not** the task's reasoning or the user's brief. Leaving them out is the point: a reviewer that knows why each choice was made will excuse it.
3. Ask it to return a list of findings, each with: the file and line (or the string), the smell number, what a person sees, and the fix. Ask it to report only smells introduced or touched by the change, plus a separate short list of ones it noticed in untouched code nearby. An empty list is a valid answer.
4. Judge each finding yourself. Fix the real ones. Reject the ones the [project notes](#2-context-leakage-in-copy) allow (the privacy line on landing and about pages), with a one-line reason.
5. If the fixes changed the UI noticeably, recapture the affected screenshots before using them anywhere.
6. Run the review **before** committing the work, or commit its fixes before anything is pushed. A PR must never report a fix that isn't in the pushed branch.

## Reporting

- **In the PR:** the `pr-description` skill puts a `## UI smells review` list in the PR body, above the collapsed reviewer block: one bullet for each thing the review removed, each thing it flagged that you kept and why, or "None found".
- **In chat:** mention it only when you removed something the user would notice ("dropped the pulsing 'Saved' badge — saving never stops, so it said nothing"). Don't report a clean pass.
- **Outside the change:** name smells in untouched code as a follow-up instead of fixing them silently.
