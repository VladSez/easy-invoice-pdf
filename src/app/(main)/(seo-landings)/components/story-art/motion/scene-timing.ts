/**
 * Typing that reads as a person at a keyboard rather than a ticker: keys land unevenly,
 * a word starts a beat later than the letters inside it run, and punctuation brings a
 * short pause. Every key is the right one; the text only ever grows.
 *
 * The rhythm is worked out from the text itself, never from `Math.random`, so the server
 * and the browser draw the same frame and every loop plays the same way.
 */

interface TypedTextArgs {
  /** The whole text, as it reads once typed. */
  text: string;
  /** When typing starts, on the scene's clock. */
  startMs: number;
  /** The average time a key takes; single keys run faster or slower around it. */
  msPerChar: number;
  /** The scene's clock, from `useSceneClock`. */
  elapsedMs: number;
}

interface TypingFrame {
  /** The text typed so far. */
  text: string;
  /** How many characters are in. */
  count: number;
  /** Whether keys are still going in, so a caret holds solid instead of blinking. */
  isKeying: boolean;
}

/** What a field shows at `elapsedMs`. */
export function typingFrame({
  text,
  startMs,
  msPerChar,
  elapsedMs,
}: TypedTextArgs): TypingFrame {
  const { landsAtMs, durationMs } = keystrokes({ text, msPerChar });

  const at = elapsedMs - startMs;

  const pending = landsAtMs.findIndex((landAtMs) => {
    return landAtMs > at;
  });

  const count = pending === -1 ? text.length : pending;

  return {
    text: text.slice(0, count),
    count,
    isKeying: at >= 0 && at < durationMs,
  };
}

/** How much of `text` has been typed by `elapsedMs`. */
export function typedText(args: TypedTextArgs) {
  return typingFrame(args).text;
}

interface TypingDurationArgs {
  text: string;
  msPerChar: number;
}

/** From the first key's start to the last key landing. */
export function typingDurationMs({ text, msPerChar }: TypingDurationArgs) {
  return keystrokes({ text, msPerChar }).durationMs;
}

interface TypingScheduleItem {
  /** When typing this text starts, on the scene's clock. */
  startMs: number;
  /** When its last character is in. */
  endMs: number;
}

interface TypingScheduleArgs {
  /** The texts, in the order they are typed. */
  texts: readonly string[];
  /** When the first text starts. */
  firstStartMs: number;
  msPerChar: number;
  /** The pause between one text's last character and the next one's first. */
  gapMs: number;
}

/** When each of several texts typed one after another starts and ends. */
export function typingSchedule({
  texts,
  firstStartMs,
  msPerChar,
  gapMs,
}: TypingScheduleArgs): TypingScheduleItem[] {
  let startMs = firstStartMs;

  return texts.map((text) => {
    const endMs = startMs + typingDurationMs({ text, msPerChar });

    const item = { startMs, endMs };

    startMs = endMs + gapMs;

    return item;
  });
}

interface KeystrokesArgs {
  text: string;
  msPerChar: number;
}

/** When each character of `text` lands, timed from the start. */
function keystrokes({ text, msPerChar }: KeystrokesArgs): Keystrokes {
  const cacheKey = `${msPerChar}|${text}`;

  const cached = KEYSTROKES_CACHE.get(cacheKey);

  if (cached) {
    return cached;
  }

  const landsAtMs: number[] = [];

  let atMs = 0;

  for (let index = 0; index < text.length; index++) {
    atMs += msPerChar * keyFactor({ text, index });

    landsAtMs.push(atMs);
  }

  const result = { landsAtMs, durationMs: atMs };

  KEYSTROKES_CACHE.set(cacheKey, result);

  return result;
}

interface KeyFactorArgs {
  text: string;
  index: number;
}

/** How long the key at `index` takes, as a multiple of the average. */
function keyFactor({ text, index }: KeyFactorArgs) {
  const char = text[index];

  const previous = index > 0 ? text[index - 1] : "";

  // an uneven hand: from 0.6 to 1.4 of the average
  let factor = 0.6 + 0.8 * seeded(`${text}#${index}`);

  if (previous === " ") {
    // a new word starts after a beat
    factor += WORD_PAUSE_FACTOR;
  } else if (PAUSE_AFTER.has(previous)) {
    factor += PUNCTUATION_PAUSE_FACTOR;
  } else if (isLetter(char) && isLetter(previous)) {
    // letters inside a word run together
    factor *= IN_WORD_FACTOR;
  }

  return factor;
}

function isLetter(char: string) {
  return /^\p{L}$/u.test(char);
}

/** A number from 0 to 1 that depends only on `seed` (FNV-1a). */
function seeded(seed: string) {
  let hash = 0x81_1c_9d_c5;

  for (let index = 0; index < seed.length; index++) {
    hash ^= seed.codePointAt(index) ?? 0;

    hash = Math.imul(hash, 0x01_00_01_93);
  }

  return (hash >>> 0) / 0xff_ff_ff_ff;
}

interface Keystrokes {
  /** When each character lands, from the start of typing. */
  landsAtMs: number[];
  durationMs: number;
}

const KEYSTROKES_CACHE = new Map<string, Keystrokes>();

const PAUSE_AFTER = new Set([",", ".", "@", ":", ";", "/"]);

const WORD_PAUSE_FACTOR = 0.9;

const PUNCTUATION_PAUSE_FACTOR = 1.3;

const IN_WORD_FACTOR = 0.85;
