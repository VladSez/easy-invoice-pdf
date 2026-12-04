import { describe, expect, it } from "vitest";

import { JSON_LD_IDS } from "@/lib/seo/json-ld-ids";

import {
  COMPARED_TOOLS,
  getTableOrder,
  OPEN_SOURCE_INVOICING_FAQ,
  PICK_BY_JOB,
} from "../open-source-invoicing-software/compared-tools";
import { buildOpenSourceInvoicingJsonLd } from "../open-source-invoicing-software/open-source-invoicing-json-ld";

describe("open source invoicing guide", () => {
  it("writes the tools up A to Z", () => {
    const names = COMPARED_TOOLS.map((tool) => {
      return tool.name;
    });

    expect(names).toEqual(
      [...names].sort((a, b) => {
        return a.localeCompare(b);
      }),
    );
  });

  it("puts our own tool first in the table and keeps the rest A to Z", () => {
    const [first, ...rest] = getTableOrder();

    expect(first?.name).toBe("EasyInvoicePDF");
    expect(
      rest.every((tool) => {
        return !tool.ours;
      }),
    ).toBe(true);
    expect(
      rest.map((tool) => {
        return tool.id;
      }),
    ).toEqual(
      COMPARED_TOOLS.filter((tool) => {
        return !tool.ours;
      }).map((tool) => {
        return tool.id;
      }),
    );
  });

  it("opens our own write-up with a disclosure", () => {
    const ours = COMPARED_TOOLS.filter((tool) => {
      return tool.ours;
    });

    expect(ours).toHaveLength(1);
    expect(ours[0]?.lead).toMatch(/^Disclosure: we build this one\./);
  });

  it("gives every tool a unique anchor and a row in 'Which one to pick'", () => {
    const ids = COMPARED_TOOLS.map((tool) => {
      return tool.id;
    });

    expect(new Set(ids).size).toBe(ids.length);
    expect(
      new Set(
        PICK_BY_JOB.map((row) => {
          return row.toolId;
        }),
      ),
    ).toEqual(new Set(ids));
  });

  it("lists at least four features for every tool, with no repeats", () => {
    for (const tool of COMPARED_TOOLS) {
      expect(tool.features.length).toBeGreaterThanOrEqual(4);
      expect(new Set(tool.features).size).toBe(tool.features.length);
    }
  });

  it("never claims the PDF has no watermark, since every PDF has a footer credit", () => {
    const copy = JSON.stringify({ COMPARED_TOOLS, OPEN_SOURCE_INVOICING_FAQ });

    expect(copy).toContain("footer credit");
    expect(copy).not.toMatch(/\bno watermark\b(?! across)/i);
    expect(copy).not.toMatch(/no branding|unbranded/i);
  });

  it("keeps em dashes out of the copy", () => {
    const copy = JSON.stringify({ COMPARED_TOOLS, OPEN_SOURCE_INVOICING_FAQ });

    expect(copy).not.toContain("—");
  });

  it("describes the page as an article by the founder about the eight tools, with the FAQ and breadcrumb", () => {
    const graph = buildOpenSourceInvoicingJsonLd("https://easyinvoicepdf.com");
    const nodes = structuredClone(graph)["@graph"] as unknown as ReadonlyArray<
      Record<string, unknown>
    >;
    const types = nodes.map((node) => {
      return node["@type"];
    });

    expect(types).toEqual(["Article", "ItemList", "FAQPage", "BreadcrumbList"]);
    expect(nodes[0]).toMatchObject({
      "@id":
        "https://easyinvoicepdf.com/open-source-invoicing-software#webpage",
      author: { "@id": JSON_LD_IDS.person, name: "Vlad Sazonau" },
      about: {
        "@id":
          "https://easyinvoicepdf.com/open-source-invoicing-software#tools",
      },
    });

    const items = nodes[1]?.itemListElement as Array<{
      position: number;
      item: Record<string, unknown>;
    }>;

    expect(items).toHaveLength(COMPARED_TOOLS.length);
    expect(items[0]).toMatchObject({
      position: 1,
      item: { "@type": "SoftwareApplication", name: "Akaunting" },
    });

    // only our own tool points at the site's app entity
    const linkedToApp = items.filter((entry) => {
      return entry.item["@id"] === JSON_LD_IDS.app;
    });

    expect(linkedToApp).toHaveLength(1);
    expect(linkedToApp[0]?.item.name).toBe("EasyInvoicePDF");
  });
});
