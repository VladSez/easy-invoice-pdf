import { describe, expect, it } from "vitest";

import { numberToWords } from "@/utils/number-to-words";

import { SPELLINGS } from "../norwegian";

describe("Norwegian spelling drawing", () => {
  it.each(SPELLINGS)(
    "spells $value in modern Bokmål, not as $older",
    ({ value, older }) => {
      const spelled = numberToWords({ value, language: "nb" });

      expect(spelled).not.toBe(older);
      expect(spelled).toBe(value === 7 ? "sju" : "tjue");
    },
  );
});
