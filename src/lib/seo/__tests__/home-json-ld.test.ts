import { describe, expect, it } from "vitest";

import { APP_PAGE_FAQ } from "@/app/(main)/(app)/app-page-faq";
import { buildHomeJsonLdGraph } from "@/app/(main)/(app)/home-json-ld";

import { JSON_LD_IDS } from "../json-ld-ids";

describe("buildHomeJsonLdGraph", () => {
  it("includes full WebSite, Organization, WebApplication, WebPage and FAQPage linked by @id", () => {
    const graph = buildHomeJsonLdGraph();
    const serializedGraph = JSON.stringify(graph);
    const parsed = JSON.parse(serializedGraph) as {
      "@graph": Array<Record<string, unknown>>;
    };

    expect(parsed["@graph"]).toHaveLength(5);

    const webSite = parsed["@graph"].find((node) => {
      return node["@type"] === "WebSite";
    });
    const organization = parsed["@graph"].find((node) => {
      return node["@type"] === "Organization";
    });
    const webApplication = parsed["@graph"].find((node) => {
      return node["@type"] === "WebApplication";
    });
    const webPage = parsed["@graph"].find((node) => {
      return node["@type"] === "WebPage";
    });

    expect(webSite).toMatchObject({
      "@id": JSON_LD_IDS.website,
      publisher: { "@id": JSON_LD_IDS.organization },
    });

    expect(organization).toMatchObject({
      "@id": JSON_LD_IDS.organization,
      name: "EasyInvoicePDF",
    });

    expect(webApplication).toMatchObject({
      "@id": JSON_LD_IDS.app,
      offers: { price: "0", priceCurrency: "EUR" },
      creator: { "@id": JSON_LD_IDS.organization },
      potentialAction: {
        "@type": "UseAction",
        name: "Start Invoicing",
        target: "https://easyinvoicepdf.com/",
      },
    });

    expect(webPage).toMatchObject({
      "@id": "https://easyinvoicepdf.com/#webpage",
      isPartOf: { "@id": JSON_LD_IDS.website },
      mainEntity: { "@id": JSON_LD_IDS.app },
    });
    expect(webPage).not.toHaveProperty("hasPart");

    const faqPage = parsed["@graph"].find((node) => {
      return node["@type"] === "FAQPage";
    });

    expect(faqPage).toMatchObject({
      "@id": "https://easyinvoicepdf.com/#faq",
      isPartOf: { "@id": "https://easyinvoicepdf.com/#webpage" },
    });
    expect(faqPage?.mainEntity).toEqual(
      APP_PAGE_FAQ.default.map(({ question, answer }) => {
        return {
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        };
      }),
    );
  });

  it("describes the route it is rendered on in its WebPage node", () => {
    const stripeTemplatePage = {
      url: "https://easyinvoicepdf.com/stripe-template",
      name: "Stripe Invoice Template - Create Free PDF Invoice",
      description: "Free Stripe invoice template.",
      faq: APP_PAGE_FAQ.stripe,
    };

    const graph = buildHomeJsonLdGraph(stripeTemplatePage) as unknown as {
      "@graph": Array<Record<string, unknown>>;
    };

    const webPages = graph["@graph"].filter((node) => {
      return node["@type"] === "WebPage";
    });

    expect(webPages).toEqual([
      expect.objectContaining({
        "@id": "https://easyinvoicepdf.com/stripe-template#webpage",
        url: stripeTemplatePage.url,
        name: stripeTemplatePage.name,
        description: stripeTemplatePage.description,
        isPartOf: { "@id": JSON_LD_IDS.website },
        mainEntity: { "@id": JSON_LD_IDS.app },
      }),
    ]);

    const faqPage = graph["@graph"].find((node) => {
      return node["@type"] === "FAQPage";
    });

    expect(faqPage).toMatchObject({
      "@id": "https://easyinvoicepdf.com/stripe-template#faq",
    });
    expect(faqPage?.mainEntity).toHaveLength(APP_PAGE_FAQ.stripe.length);
  });
});
