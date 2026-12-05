import type { Graph } from "schema-dts";

import { PROD_WEBSITE_URL } from "@/config";
import { buildBreadcrumbList } from "@/lib/seo/breadcrumb";
import {
  JSON_LD_IDS,
  pageBreadcrumbId,
  pageFaqId,
  pageWebPageId,
} from "@/lib/seo/json-ld-ids";
import { JsonLdScript } from "@/lib/seo/render-json-ld";
import { FOUNDER_PAGE_URL, OG_IMAGE_URL } from "@/lib/seo/site-entities";

import {
  CHECKED_ON_ISO,
  OPEN_SOURCE_INVOICING_AUTHOR,
  COMPARED_TOOLS,
  getDisplayOrder,
  OPEN_SOURCE_INVOICING_FAQ,
  OPEN_SOURCE_INVOICING_HEADLINE,
  OPEN_SOURCE_INVOICING_METADATA,
  OPEN_SOURCE_INVOICING_SLUG,
  PUBLISHED_ON_ISO,
} from "./compared-tools";

export function OpenSourceInvoicingJsonLd() {
  return (
    <JsonLdScript
      id={`json-ld-${OPEN_SOURCE_INVOICING_SLUG}`}
      data={buildOpenSourceInvoicingJsonLd()}
    />
  );
}

/**
 * The page as a `WebPage` holding the breadcrumb, whose main entity is an `Article` written
 * by the founder. The article's `about` is an `ItemList` of the eight tools; the FAQ follows.
 * The breadcrumb sits on the `WebPage` because schema.org defines it only there.
 *
 * The author points at the site-wide `Person` (described in full on `/founder`), so the
 * byline on the page and the one in the markup are the same person. Each list item is a
 * `SoftwareApplication` with its license and its GitHub repository. Only EasyInvoicePDF
 * points at the site's own app entity; the other seven are described, not claimed.
 */
export function buildOpenSourceInvoicingJsonLd(
  baseUrl: string = PROD_WEBSITE_URL,
): Graph {
  const pageUrl = `${baseUrl}/${OPEN_SOURCE_INVOICING_SLUG}`;
  const listId = `${pageUrl}#tools`;

  const webPageId = pageWebPageId(pageUrl);
  const articleId = `${pageUrl}#article`;

  const webPage = {
    "@type": "WebPage" as const,
    "@id": webPageId,
    url: pageUrl,
    name: OPEN_SOURCE_INVOICING_METADATA.title,
    inLanguage: "en",
    isPartOf: { "@id": JSON_LD_IDS.website },
    breadcrumb: { "@id": pageBreadcrumbId(pageUrl) },
    mainEntity: { "@id": articleId },
  };

  const article = {
    "@type": "Article" as const,
    "@id": articleId,
    url: pageUrl,
    mainEntityOfPage: { "@id": webPageId },
    headline: OPEN_SOURCE_INVOICING_HEADLINE,
    name: OPEN_SOURCE_INVOICING_METADATA.title,
    description: OPEN_SOURCE_INVOICING_METADATA.description,
    image: OG_IMAGE_URL,
    inLanguage: "en",
    datePublished: PUBLISHED_ON_ISO,
    dateModified: CHECKED_ON_ISO,
    author: {
      "@type": "Person" as const,
      "@id": JSON_LD_IDS.person,
      name: OPEN_SOURCE_INVOICING_AUTHOR.name,
      url: FOUNDER_PAGE_URL,
    },
    publisher: { "@id": JSON_LD_IDS.organization },
    isPartOf: { "@id": JSON_LD_IDS.website },
    about: { "@id": listId },
  };

  const itemList = {
    "@type": "ItemList" as const,
    "@id": listId,
    name: "Open source invoicing software",
    itemListOrder: "https://schema.org/ItemListUnordered" as const,
    numberOfItems: COMPARED_TOOLS.length,
    itemListElement: getDisplayOrder().map((tool, index) => {
      return {
        "@type": "ListItem" as const,
        position: index + 1,
        url: `${pageUrl}#${tool.id}`,
        item: {
          "@type": "SoftwareApplication" as const,
          ...(tool.ours ? { "@id": JSON_LD_IDS.app } : {}),
          name: tool.name,
          description: tool.lead,
          applicationCategory: "BusinessApplication",
          license: tool.license,
          featureList: [...tool.features],
          screenshot: `${baseUrl}/${OPEN_SOURCE_INVOICING_SLUG}/${tool.id}.webp`,
          sameAs: [`https://github.com/${tool.repo}`],
        },
      };
    }),
  };

  const faqPage = {
    "@type": "FAQPage" as const,
    "@id": pageFaqId(pageUrl),
    mainEntity: OPEN_SOURCE_INVOICING_FAQ.map((item) => {
      return {
        "@type": "Question" as const,
        name: item.question,
        acceptedAnswer: { "@type": "Answer" as const, text: item.answer },
      };
    }),
  };

  const breadcrumb = buildBreadcrumbList({
    pageUrl,
    items: [
      { name: "Start Invoicing", item: `${baseUrl}/` },
      { name: "Open source invoicing software" },
    ],
  });

  return {
    "@context": "https://schema.org",
    "@graph": [webPage, article, itemList, faqPage, breadcrumb],
  };
}
