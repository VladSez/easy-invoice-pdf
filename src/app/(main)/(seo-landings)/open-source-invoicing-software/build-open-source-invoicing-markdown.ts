import { PROD_WEBSITE_URL } from "@/config";

import {
  CHECKED_ON,
  CHECKED_ON_ISO,
  COMPARED_TOOLS,
  FINDINGS,
  getComparedTool,
  getDisplayOrder,
  getSources,
  HOW_TO_CHOOSE,
  LEFT_OUT,
  METHOD,
  OPEN_SOURCE_INVOICING_AUTHOR,
  OPEN_SOURCE_INVOICING_DEK,
  OPEN_SOURCE_INVOICING_FAQ,
  OPEN_SOURCE_INVOICING_HEADLINE,
  OPEN_SOURCE_INVOICING_METADATA,
  OPEN_SOURCE_INVOICING_SLUG,
  PICK_BY_JOB,
  PUBLISHED_ON,
  PUBLISHED_ON_ISO,
  SHORT_ANSWER_INTRO,
  SHORT_ANSWER_PICKS,
  UPDATED_ON,
} from "./compared-tools";

/** Where the Markdown copy of the article is served, next to the page itself. */
export const OPEN_SOURCE_INVOICING_MARKDOWN_PATH = `/${OPEN_SOURCE_INVOICING_SLUG}.md`;

/**
 * The article as Markdown, for the `.md` link and "Copy as Markdown": YAML frontmatter,
 * then the same sections as the page, in the same order, built from the same data so the
 * two never drift apart. Links are absolute, since the file is read away from the site.
 */
export function buildOpenSourceInvoicingMarkdown() {
  const pageUrl = `${PROD_WEBSITE_URL}/${OPEN_SOURCE_INVOICING_SLUG}`;
  const author = OPEN_SOURCE_INVOICING_AUTHOR;

  const frontmatter = [
    "---",
    `title: ${yamlString(OPEN_SOURCE_INVOICING_HEADLINE)}`,
    `description: ${yamlString(OPEN_SOURCE_INVOICING_METADATA.description)}`,
    `url: ${pageUrl}`,
    "lang: en",
    `author: ${yamlString(author.name)}`,
    `published: ${PUBLISHED_ON_ISO}`,
    `updated: ${CHECKED_ON_ISO}`,
    `keywords: ${yamlString(OPEN_SOURCE_INVOICING_METADATA.keywords)}`,
    "---",
  ].join("\n");

  const shortAnswer = [
    `> ${SHORT_ANSWER_INTRO}`,
    ">",
    ...SHORT_ANSWER_PICKS.map((pick) => {
      const tools = pick.toolIds
        .map((toolId) => {
          return getComparedTool(toolId).name;
        })
        .join(", ");

      return `> - **${pick.need}:** ${tools}${pick.note ? ` (${pick.note})` : ""}`;
    }),
  ].join("\n");

  const table = [
    "| Tool | License | Free limits | Paid from | Recurring | Best for | Website |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...getDisplayOrder().map((tool) => {
      return `| ${[
        tool.name,
        `${tool.license} (${tool.licenseNote})`,
        tool.freeLimits,
        tool.paidFrom,
        tool.recurring ? "Yes" : "No",
        tool.bestFor,
        `[${tool.site}](https://${tool.site})`,
      ]
        .map((cell) => {
          return escapeTableCell(cell);
        })
        .join(" | ")} |`;
    }),
  ].join("\n");

  const tools = getDisplayOrder().map((tool, index) => {
    return [
      `### ${String(index + 1)}. ${tool.name}`,
      `**Best for:** ${tool.bestFor}`,
      tool.lead,
      [
        `- **License:** ${tool.license}, ${tool.licenseNote}`,
        `- **Hosted:** ${tool.hosted}`,
        `- **Self-host on:** ${tool.selfHost}`,
        `- **Last release:** ${tool.lastRelease}`,
        `- **Features:** ${tool.features.join(", ")}`,
      ].join("\n"),
      `Good at:\n\n${bullets(tool.good)}`,
      `Leaves out:\n\n${bullets(tool.missing)}`,
      `**Pricing:** ${tool.pricing}`,
      `[Website](https://${tool.site}) · [Code on GitHub](https://github.com/${tool.repo})`,
    ].join("\n\n");
  });

  const sections = [
    frontmatter,
    `# ${OPEN_SOURCE_INVOICING_HEADLINE}`,
    `By ${author.name}, ${author.role} · Published ${PUBLISHED_ON}${UPDATED_ON ? ` · Updated ${UPDATED_ON}` : ""}`,
    OPEN_SOURCE_INVOICING_DEK,
    shortAnswer,
    "## What we found",
    bullets(FINDINGS),
    "## How we checked",
    bullets(METHOD),
    "## Open source invoicing software compared",
    "We make EasyInvoicePDF, so it's listed first here and below; the rest run A to Z. Prices are for the cheapest paid plan, per month.",
    table,
    `## The ${String(COMPARED_TOOLS.length)} tools`,
    ...tools,
    "## How to choose open source invoicing software",
    ...HOW_TO_CHOOSE.flatMap((item) => {
      return [`### ${item.question}`, item.answer];
    }),
    "## Which one to pick",
    bullets(
      PICK_BY_JOB.map((row) => {
        return `${row.job}: ${getComparedTool(row.toolId).name}`;
      }),
    ),
    "## Tools we left out",
    bullets(
      LEFT_OUT.map((item) => {
        return `**${item.name}:** ${item.reason}`;
      }),
    ),
    "## Questions people ask",
    ...OPEN_SOURCE_INVOICING_FAQ.flatMap((item) => {
      return [`### ${item.question}`, item.answer];
    }),
    "## Sources",
    `Checked on ${CHECKED_ON}.`,
    getSources()
      .map((source, index) => {
        return `${String(index + 1)}. [${source.title}](${source.url}) (${source.publisher})`;
      })
      .join("\n"),
  ];

  return `${sections.join("\n\n")}\n`;
}

/** Minutes to read the article at 230 words a minute, for the line above the title. */
export function getOpenSourceInvoicingReadingMinutes() {
  const words = buildOpenSourceInvoicingMarkdown()
    .split(/\s+/)
    .filter(Boolean).length;

  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

function bullets(items: readonly string[]) {
  return items
    .map((item) => {
      return `- ${item}`;
    })
    .join("\n");
}

/** A YAML double-quoted scalar: JSON's string syntax is a subset of it. */
function yamlString(value: string) {
  return JSON.stringify(value);
}

function escapeTableCell(value: string) {
  return value.replace(/\|/g, String.raw`\|`);
}

const WORDS_PER_MINUTE = 230;
