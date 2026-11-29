interface TypedTextArgs {
  /** The whole text, as it reads once typed. */
  text: string;
  /** When typing starts, on the scene's clock. */
  startMs: number;
  /** How long each character takes. */
  msPerChar: number;
  /** The scene's clock, from `useSceneClock`. */
  elapsedMs: number;
}

/** How much of `text` has been typed by `elapsedMs`. */
export function typedText({
  text,
  startMs,
  msPerChar,
  elapsedMs,
}: TypedTextArgs) {
  const count = Math.floor((elapsedMs - startMs) / msPerChar);

  return text.slice(0, Math.min(text.length, Math.max(0, count)));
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
    const endMs = startMs + text.length * msPerChar;

    const item = { startMs, endMs };

    startMs = endMs + gapMs;

    return item;
  });
}
