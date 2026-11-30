import { toast } from "sonner";

import { BUG_REPORT_URL, DISCORD_BUG_REPORTS_URL } from "@/config";

/**
 * Displays a toast notification indicating an error occurred while generating a PDF document.
 * Provides troubleshooting steps and where to report the bug (Discord or the bug board).
 */
export function ErrorGeneratingPdfToast() {
  return toast.error(
    <span>
      <strong>Error Generating PDF Document</strong>
      <br />
      Please try the following:
      <br />
      1. Reload the page
      <br />
      2. Try using a different browser (Chrome or Firefox recommended)
      <br />
      3. Report it on{" "}
      <a
        href={DISCORD_BUG_REPORTS_URL}
        className="underline hover:text-blue-600"
        target="_blank"
        rel="noopener noreferrer"
      >
        Discord
      </a>{" "}
      or{" "}
      <a
        href={BUG_REPORT_URL}
        className="underline hover:text-blue-600"
        target="_blank"
        rel="noopener noreferrer"
      >
        submit a bug report
      </a>
    </span>,
    {
      id: "error-generating-pdf-toast",
      duration: Infinity,
    },
  );
}
