import { describe, expect, it } from "vitest";

import {
  typedText,
  typingDurationMs,
  typingFrame,
  typingSchedule,
} from "../scene-timing";

/** Every frame of typing `text`, one per millisecond, until it is done. */
function frames({ text, msPerChar }: { text: string; msPerChar: number }) {
  const durationMs = typingDurationMs({ text, msPerChar });

  return Array.from({ length: Math.ceil(durationMs) + 2 }, (_, elapsedMs) => {
    return typingFrame({ text, startMs: 0, msPerChar, elapsedMs });
  });
}

/** When each character of `text` first lands, to the millisecond. */
function keyLandingTimes({
  text,
  msPerChar,
}: {
  text: string;
  msPerChar: number;
}) {
  const counts = frames({ text, msPerChar }).map((frame) => {
    return frame.correctCount;
  });

  return Array.from(text, (_, index) => {
    return counts.indexOf(index + 1);
  });
}

/** Whether keys are going in at `elapsedMs` while "hello" is typed at 50 ms a key. */
function isKeyingHelloAt(elapsedMs: number) {
  return typingFrame({ text: "hello", startMs: 0, msPerChar: 50, elapsedMs })
    .isKeying;
}

const SELLER_TEXTS = [
  "Marta Silva",
  "Rua das Flores 21, 1200-195 Lisboa",
  "marta@silva.design",
  "Dana Ortiz",
  "418 Elm St, Austin, TX 78701",
  "dana@ortiz.dev",
] as const;

describe("typedText", () => {
  it("shows nothing before typing starts", () => {
    expect(
      typedText({ text: "hello", startMs: 100, msPerChar: 10, elapsedMs: 99 }),
    ).toBe("");
  });

  it("ends on the whole text", () => {
    for (const text of SELLER_TEXTS) {
      expect(
        typedText({ text, startMs: 0, msPerChar: 55, elapsedMs: 99_999 }),
      ).toBe(text);
    }
  });

  it("plays the same way every time", () => {
    const first = frames({ text: SELLER_TEXTS[1], msPerChar: 55 });

    const second = frames({ text: SELLER_TEXTS[1], msPerChar: 55 });

    expect(second).toStrictEqual(first);
  });
});

describe("typingFrame", () => {
  it("keys in unevenly, not one character per fixed step", () => {
    const landedAt = keyLandingTimes({ text: "Rua das Flores", msPerChar: 50 });

    const gaps = new Set(
      landedAt.slice(1).map((at, index) => {
        return at - landedAt[index];
      }),
    );

    expect(gaps.size).toBeGreaterThan(3);
  });

  it("only ever shows the text typed so far, plus at most one slipped key", () => {
    for (const text of SELLER_TEXTS) {
      for (const frame of frames({ text, msPerChar: 55 })) {
        expect(frame.text).toBe(
          text.slice(0, frame.correctCount) + frame.stray,
        );

        expect(frame.stray.length).toBeLessThanOrEqual(1);
      }
    }
  });

  it("slips on some longer texts, and erases the slip before going on", () => {
    const slipped = SELLER_TEXTS.filter((text) => {
      return frames({ text, msPerChar: 55 }).some((frame) => {
        return frame.stray !== "";
      });
    });

    expect(slipped.length).toBeGreaterThan(0);

    expect(slipped.length).toBeLessThan(SELLER_TEXTS.length);
  });

  it("never slips inside a number, so a typed price never jumps", () => {
    for (const text of ["1800", "250", "123456789012"]) {
      for (const frame of frames({ text, msPerChar: 140 })) {
        expect(frame.stray).toBe("");
      }
    }
  });

  it("holds the caret solid only while keys go in", () => {
    const durationMs = typingDurationMs({ text: "hello", msPerChar: 50 });

    expect(isKeyingHelloAt(-1)).toBe(false);

    expect(isKeyingHelloAt(durationMs / 2)).toBe(true);

    expect(isKeyingHelloAt(durationMs)).toBe(false);
  });
});

describe("typingSchedule", () => {
  it("starts each text a gap after the one before ends", () => {
    const [first, second] = typingSchedule({
      texts: ["abc", "de"],
      firstStartMs: 100,
      msPerChar: 10,
      gapMs: 50,
    });

    expect(first.startMs).toBe(100);

    expect(first.endMs).toBe(
      100 + typingDurationMs({ text: "abc", msPerChar: 10 }),
    );

    expect(second.startMs).toBe(first.endMs + 50);

    expect(second.endMs).toBe(
      second.startMs + typingDurationMs({ text: "de", msPerChar: 10 }),
    );
  });

  it("types the hero seller fields well inside the scene's 9 s loop", () => {
    for (const texts of [SELLER_TEXTS.slice(0, 3), SELLER_TEXTS.slice(3)]) {
      const schedule = typingSchedule({
        texts,
        firstStartMs: 200,
        msPerChar: 55,
        gapMs: 400,
      });

      // leaves a few seconds to read the filled-in form before the loop restarts
      expect(schedule.at(-1)?.endMs).toBeLessThan(7000);
    }
  });
});
