import { cn } from "@/lib/utils";

interface StoryComparisonTableProps {
  /** The two compared columns' headings, this tool's first. */
  columns: readonly [string, string];
  rows: readonly { feature: string; first: string; second: string }[];
  /** Greys the second column, when it is the alternative rather than a peer. */
  isSecondMuted?: boolean;
}

/**
 * A two-way comparison for a story landing's own section, as a real table with row and
 * column headers. It scrolls inside its box on a phone rather than squeezing.
 */
export function StoryComparisonTable({
  columns,
  rows,
  isSecondMuted = true,
}: StoryComparisonTableProps) {
  const muted = isSecondMuted ? "text-neutral-600" : "";

  return (
    <div className="overflow-x-auto rounded-2xl border border-neutral-200">
      <table className="w-full min-w-[520px] border-separate border-spacing-0 text-[15px]">
        <thead>
          <tr className="bg-neutral-100 text-left">
            <th scope="col" className="px-[18px] py-3.5 font-semibold">
              <span className="sr-only">Compared on</span>
            </th>
            <th scope="col" className="px-[18px] py-3.5 font-semibold">
              {columns[0]}
            </th>
            <th
              scope="col"
              className={cn("px-[18px] py-3.5 font-semibold", muted)}
            >
              {columns[1]}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const cell = cn(
              "px-[18px] py-3.5",
              index < rows.length - 1 && "border-b border-neutral-200",
            );

            return (
              <tr key={row.feature}>
                <th scope="row" className={cn(cell, "text-left font-medium")}>
                  {row.feature}
                </th>
                <td className={cell}>{row.first}</td>
                <td className={cn(cell, muted)}>{row.second}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
