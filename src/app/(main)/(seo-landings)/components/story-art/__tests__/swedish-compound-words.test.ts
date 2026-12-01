import { describe, expect, it } from "vitest";

import { numberToWords } from "@/utils/number-to-words";

import { COMPOUND_PARTS } from "../swedish";

describe("Swedish compound words drawing", () => {
  it("joins into the app's own spelling of 1234, ett + tusen losing one t", () => {
    const joined = COMPOUND_PARTS.join("").replace("etttusen", "ettusen");

    expect(joined).toBe(numberToWords({ value: 1234, language: "sv" }));
  });
});
