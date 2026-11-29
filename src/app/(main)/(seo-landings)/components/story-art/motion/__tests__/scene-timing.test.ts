import { describe, expect, test } from "vitest";

import { typedText, typingSchedule } from "../scene-timing";

describe("typedText", () => {
  test("shows nothing before typing starts", () => {
    expect(
      typedText({ text: "hello", startMs: 100, msPerChar: 10, elapsedMs: 50 }),
    ).toBe("");
  });

  test("shows one more character every msPerChar", () => {
    expect(
      typedText({ text: "hello", startMs: 100, msPerChar: 10, elapsedMs: 125 }),
    ).toBe("he");
  });

  test("stops at the whole text", () => {
    expect(
      typedText({ text: "hello", startMs: 0, msPerChar: 10, elapsedMs: 9999 }),
    ).toBe("hello");
  });
});

describe("typingSchedule", () => {
  test("starts each text a gap after the one before ends", () => {
    expect(
      typingSchedule({
        texts: ["abc", "de"],
        firstStartMs: 100,
        msPerChar: 10,
        gapMs: 50,
      }),
    ).toStrictEqual([
      { startMs: 100, endMs: 130 },
      { startMs: 180, endMs: 200 },
    ]);
  });
});
