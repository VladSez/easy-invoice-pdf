"use client";

import { cn } from "@/lib/utils";

import { typingFrame, typingSchedule } from "./scene-timing";
import { useSceneClock } from "./use-scene-clock";

interface TypedTerminalProps {
  lines: readonly TerminalLine[];
  /** The `<pre>`'s classes: the code font and the padding of the card it sits in. */
  className?: string;
}

/**
 * A terminal session that plays out once it is on screen: each command is typed after
 * its prompt, and the output under the last one arrives when it is done, as if it ran.
 * It plays once and stays on its last frame; Reduced Motion starts there.
 *
 * Lines not reached yet keep their height, so the card around it never grows.
 */
export function TypedTerminal({ lines, className }: TypedTerminalProps) {
  const commands = lines.filter((line) => {
    return line.prompt !== undefined;
  });

  const schedule = typingSchedule({
    texts: commands.map((line) => {
      return lineText(line);
    }),
    firstStartMs: FIRST_START_MS,
    msPerChar: MS_PER_CHAR,
    gapMs: GAP_MS,
  });

  const outputAtMs = (schedule.at(-1)?.endMs ?? 0) + OUTPUT_DELAY_MS;

  const { ref, elapsedMs } = useSceneClock({
    durationMs: outputAtMs + OUTPUT_DELAY_MS,
  });

  // which command each line is, for its slot in the schedule
  const commandIndexes = lines.map((_, lineIndex) => {
    return lines.slice(0, lineIndex).filter((line) => {
      return line.prompt !== undefined;
    }).length;
  });

  return (
    <pre ref={ref} className={className}>
      {lines.map((line, lineIndex) => {
        if (line.prompt === undefined) {
          return (
            // lines can repeat, and the list never reorders
            <span
              key={lineIndex}
              className={cn(
                "block transition-opacity duration-300 ease-out-strong",
                elapsedMs >= outputAtMs ? "opacity-100" : "opacity-0",
              )}
            >
              <Segments segments={line.segments} />
            </span>
          );
        }

        const { startMs, endMs } = schedule[commandIndexes[lineIndex]];

        const frame = typingFrame({
          text: lineText(line),
          startMs,
          msPerChar: MS_PER_CHAR,
          elapsedMs,
        });

        const isTyping = elapsedMs >= startMs && elapsedMs < endMs + GAP_MS;

        return (
          <span
            key={lineIndex}
            className={cn(
              "block",
              elapsedMs >= startMs - PROMPT_LEAD_MS ? null : "invisible",
            )}
          >
            <span className={line.promptClassName}>{line.prompt}</span>
            <Segments segments={line.segments} count={frame.correctCount} />
            {frame.stray}
            {isTyping ? (
              // solid while keys go in, blinking in the pause before the next command
              <span
                className={cn(
                  "text-neutral-400",
                  frame.isKeying ? null : "animate-caret-blink",
                )}
              >
                ▍
              </span>
            ) : null}
          </span>
        );
      })}
    </pre>
  );
}

interface SegmentsProps {
  segments: TerminalLine["segments"];
  /** How many characters to show, counted across the segments. All of them if left out. */
  count?: number;
}

/** A line's tinted runs, cut off after `count` characters. */
function Segments({ segments, count = Infinity }: SegmentsProps) {
  let remaining = Math.max(0, count);

  return segments.map((segment, index) => {
    const text = segment.text.slice(0, remaining);

    remaining -= text.length;

    return text ? (
      <span key={index} className={segment.className}>
        {text}
      </span>
    ) : null;
  });
}

function lineText(line: TerminalLine) {
  return line.segments
    .map((segment) => {
      return segment.text;
    })
    .join("");
}

/** One line of the session, with its tints resolved to class names on the server. */
export interface TerminalLine {
  /** The prompt before a command, e.g. `"$ "`. An output line has none. */
  prompt?: string;
  promptClassName?: string;
  segments: readonly { text: string; className?: string }[];
}

const FIRST_START_MS = 150;

const MS_PER_CHAR = 28;

const GAP_MS = 260;

/** The prompt shows a moment before its command starts, as a shell prints it first. */
const PROMPT_LEAD_MS = 150;

const OUTPUT_DELAY_MS = 350;
