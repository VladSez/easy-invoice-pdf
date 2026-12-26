import type { Config } from "tailwindcss";

// relative, not `@/`: Tailwind loads this config through jiti, which does not resolve
// the tsconfig path aliases
import { hitAreaPlugin } from "./src/lib/tailwind-hit-area-plugin";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./content/**/*.{md,mdx}",
  ],
  theme: {
    extend: {
      // Inline `code` in prose (changelog posts): drop the plugin's literal backtick
      // pseudo-elements and render it as a quiet chip instead.
      typography: ({ theme }: { theme: (path: string) => string }) => {
        return {
          DEFAULT: {
            css: {
              code: {
                fontWeight: "500",
                color: theme("colors.gray.900"),
                fontSize: "0.875em",
                backgroundColor: theme("colors.gray.100"),
                border: `1px solid ${theme("colors.gray.300")}`,
                borderRadius: "0.375rem",
                padding: "0.125rem 0.375rem",
                // keeps the padding and border on both halves when a chip wraps
                boxDecorationBreak: "clone",
                WebkitBoxDecorationBreak: "clone",
              },
              "code::before": { content: "none" },
              "code::after": { content: "none" },
            },
          },
          invert: {
            css: {
              code: {
                backgroundColor: theme("colors.gray.800"),
                color: theme("colors.gray.50"),
                borderColor: theme("colors.gray.700"),
              },
            },
          },
        };
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      transitionTimingFunction: {
        // Strong ease-out. The built-in `ease-out` is too weak to read as intentional.
        "out-strong": "cubic-bezier(0.23, 1, 0.32, 1)",
        // Strong ease-in-out, for something that moves across the screen, like a tab pill.
        "in-out-strong": "cubic-bezier(0.77, 0, 0.175, 1)",
      },
      keyframes: {
        // a value replaced in place: the new one settles from just below, its blur
        // clearing, so the eye reads one value changing rather than two swapping
        "value-in": {
          from: {
            opacity: "0",
            transform: "translateY(4px)",
            filter: "blur(2px)",
          },
          to: { opacity: "1", transform: "none", filter: "none" },
        },
        // a text caret: on for half the beat, off for the other half, no fade
        "caret-blink": {
          "0%, 49%": { opacity: "1" },
          "50%, 100%": { opacity: "0" },
        },
        // The snowman's routine: all but the blink share one 30s timeline, each move with a
        // slot of its own. It is pixel art, so every move steps by whole pixels. Inside the
        // drawing 1px is one of its pixels; the hop and the walk move all of it, 2.5px for each.
        "snowman-hop": {
          "0%, 10.5%, 12%, 100%": { transform: "none" },
          "10%, 11.5%": { transform: "translateY(-2.5px)" },
        },
        "snowman-walk": getSnowmanWalkKeyframes(),
        // the last two are for the walk: it looks where it is going
        "snowman-look": {
          "0%, 26%, 30%, 61%, 98%, 100%": { transform: "none" },
          "22%, 89%": { transform: "translateX(-1px)" },
          "27%, 52%": { transform: "translateX(1px)" },
        },
        // the resting forearm points down; mirrored, it points up
        "snowman-wave": {
          "0%, 51%, 100%": { transform: "none" },
          "42%, 45%, 48%": { transform: "translateY(19px) scaleY(-1)" },
          "43.5%, 46.5%, 49.5%": { transform: "translateY(20px) scaleY(-1)" },
        },
        "snowman-hat": {
          "0%, 68%, 100%": { transform: "none" },
          "62%, 67.5%": { transform: "translateY(-1px)" },
          "62.5%": { transform: "translateY(-2px)" },
        },
        "snowman-scarf": {
          "0%, 81.5%, 84.5%, 87.5%, 100%": { transform: "none" },
          "80%, 83%, 86%": { transform: "translateX(1px)" },
        },
        "snowman-blink": {
          "0%, 63%, 100%": { opacity: "1" },
          "60%": { opacity: "0" },
        },
        "tree-twinkle": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.25" },
        },
        // the flakes in the snow button's globe, from above the glass to its floor,
        // in steps of 90ms like the snow on the page, which saves repaints
        "snow-globe-fall": {
          to: { transform: "translateY(36px)" },
        },
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
        heartbeat: {
          "0%": { transform: "scale(1)" },
          "25%": { transform: "scale(1.4)" },
          "50%": { transform: "scale(1)" },
          "75%": { transform: "scale(1.4)" },
          "100%": { transform: "scale(1)" },
        },
        "pulse-arrow": {
          "0%, 70%, 100%": {
            transform: "translateX(0)",
          },
          "75%": {
            transform: "translateX(4px)",
          },
          "80%": {
            transform: "translateX(0)",
          },
          "85%": {
            transform: "translateX(4px)",
          },
          "90%": {
            transform: "translateX(0)",
          },
          "95%": {
            transform: "translateX(4px)",
          },
        },
        "star-hover": {
          "0%, 100%": {
            transform: "scale(1)",
            fill: "rgb(250 204 21)", // fill-yellow-400
            color: "rgb(234 179 8)", // text-yellow-500
            filter: "none",
          },
          "50%": {
            transform: "scale(1.1)",
            fill: "rgb(255 215 0)", // gold
            color: "rgb(255 165 0)", // orange-gold
            filter:
              "drop-shadow(0 2px 4px rgb(255 215 0 / 0.3)) drop-shadow(0 1px 2px rgb(255 165 0 / 0.2)) brightness(1.1)",
          },
        },
        "rotate-shine": {
          "0%": {
            opacity: "0",
            transform: "rotate(0deg) translate(-50%, -50%)",
          },
          "60%": {
            opacity: "0",
            transform: "rotate(0deg) translate(-50%, -50%)",
          },
          "66%": { opacity: "0.15" },
          "72%": { opacity: "1" },
          "80%": { opacity: "1" },
          "92%": { opacity: "0" },
          "100%": {
            opacity: "0",
            transform: "rotate(360deg) translate(-50%, -50%)",
          },
        },
      },
      animation: {
        "snowman-hop": "snowman-hop 30s steps(1, end) infinite",
        "snowman-walk": "snowman-walk 30s steps(1, end) infinite",
        "snowman-look": "snowman-look 30s steps(1, end) infinite",
        "snowman-wave": "snowman-wave 30s steps(1, end) infinite",
        "snowman-hat": "snowman-hat 30s steps(1, end) infinite",
        "snowman-scarf": "snowman-scarf 30s steps(1, end) infinite",
        "snowman-blink": "snowman-blink 4s steps(1, end) infinite",
        "tree-twinkle": "tree-twinkle 2.4s steps(1, end) infinite",
        // half a cycle ahead, so the two sets of lights take turns
        "tree-twinkle-offset": "tree-twinkle 2.4s steps(1, end) -1.2s infinite",
        "snow-globe-fall": "snow-globe-fall 5s steps(55, end) infinite",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        heartbeat: "heartbeat 3s ease-in-out infinite 5s", // 3s = duration of animation, infinite = repeat forever, 5s = delay before starting animation,
        "pulse-arrow": "pulse-arrow 5s infinite",
        "star-hover": "star-hover 2s ease-in-out infinite 6s",
        "rotate-shine": "rotate-shine 5s ease-in-out infinite",
        "caret-blink": "caret-blink 1s step-end infinite",
        "value-in": "value-in 220ms cubic-bezier(0.23, 1, 0.32, 1)",
      },
    },
  },
  plugins: [
    // tailwind v3 resolves published plugins through CJS `require`
    // oxlint-disable-next-line typescript/no-require-imports
    require("tailwindcss-animate"),
    // oxlint-disable-next-line typescript/no-require-imports
    require("@tailwindcss/typography"),
    hitAreaPlugin,
  ],
};
export default config;

/** The snowman's walk: 12 of its pixels to the right, and later back, bobbing on every other step. */
function getSnowmanWalkKeyframes() {
  const steps = 12;
  const stepLength = 0.75;
  const pixelSize = 2.5;
  const keyframes: Record<string, { transform: string }> = {
    "0%, 100%": { transform: "none" },
  };

  for (let step = 1; step <= steps; step += 1) {
    const lift = step % 2 === 0 ? 0 : -pixelSize;

    keyframes[`${52 + (step - 1) * stepLength}%`] = {
      transform: `translate(${step * pixelSize}px, ${lift}px)`,
    };
    keyframes[`${89 + (step - 1) * stepLength}%`] = {
      transform: `translate(${(steps - step) * pixelSize}px, ${lift}px)`,
    };
  }

  return keyframes;
}
