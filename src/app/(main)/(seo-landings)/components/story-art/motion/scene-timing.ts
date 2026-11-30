/**
 * Typing that reads as a person at a keyboard rather than a ticker: keys land unevenly,
 * a word starts a beat later than the letters inside it run, punctuation brings a short
 * pause, and a longer text may get one slip, a neighbouring key, noticed and backspaced.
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
  /** What the field shows: the text typed so far, plus a slipped key not yet erased. */
  text: string;
  /** How many characters of the real text are in, ignoring a slipped key. */
  correctCount: number;
  /** A slipped key on screen, waiting to be backspaced. Empty most of the time. */
  stray: string;
  /** Whether keys are still going in, so a caret holds solid instead of blinking. */
  isKeying: boolean;
}

/** What a field shows at `elapsedMs`, with the slip included while it is on screen. */
export function typingFrame({
  text,
  startMs,
  msPerChar,
  elapsedMs,
}: TypedTextArgs): TypingFrame {
  const { keys, durationMs } = keystrokes({ text, msPerChar });

  const at = elapsedMs - startMs;

  let correctCount = 0;

  let stray = "";

  for (const key of keys) {
    if (key.atMs > at) {
      break;
    }

    if (key.kind === "type") {
      correctCount += 1;
    } else if (key.kind === "slip") {
      stray = key.char;
    } else {
      stray = "";
    }
  }

  return {
    text: text.slice(0, correctCount) + stray,
    correctCount,
    stray,
    isKeying: at >= 0 && at < durationMs,
  };
}

/** How much of `text` has been typed by `elapsedMs`, a slipped key included. */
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

/** Every key press for `text`, timed from the start, slip and backspace included. */
function keystrokes({ text, msPerChar }: KeystrokesArgs): Keystrokes {
  const cacheKey = `${msPerChar}|${text}`;

  const cached = KEYSTROKES_CACHE.get(cacheKey);

  if (cached) {
    return cached;
  }

  const slipIndex = pickSlipIndex(text);

  const keys: Keystroke[] = [];

  let atMs = 0;

  for (let index = 0; index < text.length; index++) {
    atMs += msPerChar * keyFactor({ text, index });

    if (index === slipIndex) {
      keys.push({ kind: "slip", atMs, char: neighbourKey(text[index]) });

      // the slip is seen, then erased
      atMs += msPerChar * NOTICE_FACTOR;

      keys.push({ kind: "erase", atMs, char: "" });

      atMs += msPerChar * RETYPE_FACTOR;
    }

    keys.push({ kind: "type", atMs, char: text[index] });
  }

  const result = { keys, durationMs: atMs };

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

/**
 * Where a text gets its one slip, or -1. Only a longer text, only some of them, and only
 * inside a word, so a digit of a price or a punctuation mark never comes out wrong.
 */
function pickSlipIndex(text: string) {
  if (text.length < MIN_SLIP_LENGTH || seeded(`${text}#slip`) < 0.4) {
    return -1;
  }

  const candidates: number[] = [];

  for (let index = 2; index < text.length - 1; index++) {
    if (
      isLetter(text[index]) &&
      isLetter(text[index - 1]) &&
      neighbourKey(text[index]) !== text[index]
    ) {
      candidates.push(index);
    }
  }

  if (candidates.length === 0) {
    return -1;
  }

  return candidates[Math.floor(seeded(`${text}#at`) * candidates.length)];
}

/** The key next to `char` on a QWERTY keyboard, in the same case. */
function neighbourKey(char: string) {
  const lower = char.toLowerCase();

  for (const row of QWERTY_ROWS) {
    const position = row.indexOf(lower);

    if (position === -1) {
      continue;
    }

    const neighbour =
      position < row.length - 1 ? row[position + 1] : row[position - 1];

    return char === lower ? neighbour : neighbour.toUpperCase();
  }

  return char;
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

interface Keystroke {
  kind: "type" | "slip" | "erase";
  /** When the key lands, from the start of typing. */
  atMs: number;
  char: string;
}

interface Keystrokes {
  keys: Keystroke[];
  durationMs: number;
}

const KEYSTROKES_CACHE = new Map<string, Keystrokes>();

const QWERTY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"] as const;

const PAUSE_AFTER = new Set([",", ".", "@", ":", ";", "/"]);

const WORD_PAUSE_FACTOR = 0.9;

const PUNCTUATION_PAUSE_FACTOR = 1.3;

const IN_WORD_FACTOR = 0.85;

/** The pause while the slip is looked at, before the backspace. */
const NOTICE_FACTOR = 4;

/** From the backspace to the right key. */
const RETYPE_FACTOR = 1.6;

const MIN_SLIP_LENGTH = 10;
