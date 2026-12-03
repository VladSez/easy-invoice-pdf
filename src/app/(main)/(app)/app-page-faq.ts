import type { SupportedTemplates } from "@/app/schema";

/** One question and answer from the FAQ below an invoice app route's editor. */
export interface AppPageFaqItem {
  question: string;
  /** Plain text: it is shown as is and also published as the `FAQPage` answer. */
  answer: string;
}

/**
 * The FAQ of each invoice app route. The visible FAQ under the editor and the route's
 * `FAQPage` JSON-LD both read it, so the structured data always matches the page.
 *
 * Kept outside the components so the server-rendered JSON-LD imports plain data.
 *
 * "No watermark" only with the footer credit next to it: every PDF prints a small
 * "Created with easyinvoicepdf.com" line (`invoice-footer.tsx`, `stripe-footer.tsx`).
 */
export const APP_PAGE_FAQ = {
  default: [
    {
      question: "Is EasyInvoicePDF really free?",
      answer:
        'Yes. There is no paid plan and no limit on how many invoices you make. There is no watermark across the invoice, only a small "Created with easyinvoicepdf.com" line in the footer.',
    },
    {
      question: "Do I need an account?",
      answer:
        "No. There is no signup and no email step. Open the page and start typing.",
    },
    {
      question: "Where is my invoice data stored?",
      answer:
        "In your own browser's storage. The PDF is generated on your device, so the invoice never reaches a server. Clearing your browser data removes it, so keep the PDFs you need.",
    },
    {
      question: "Is EasyInvoicePDF open source?",
      answer:
        "Yes. The code is on GitHub under AGPL-3.0, so you can read it or host your own copy.",
    },
    {
      question: "Can I add my logo?",
      answer:
        "Yes. Both templates accept a JPEG, PNG or WebP logo at the top of the invoice.",
    },
    {
      question: "Is this accounting software?",
      answer:
        "No. It makes invoice PDFs and does not track payments, file taxes or keep books. Check the invoice against the rules that apply to your business.",
    },
  ],
  stripe: [
    {
      question: "Do I need a Stripe account to use this template?",
      answer:
        "No. The template copies the look of a Stripe invoice, but nothing here connects to Stripe. You type the details and download a PDF.",
    },
    {
      question: "Can my client pay from the invoice?",
      answer:
        "Only through a link you add. Paste any payment URL, such as a Stripe Payment Link, PayPal or your bank's page, into Pay online and it becomes a clickable link in the PDF. You can put the same link in the QR code field too.",
    },
    {
      question: "Is the Stripe invoice template free?",
      answer:
        'Yes. There is no paid plan and no limit on how many invoices you download. There is no watermark across the invoice, only a small "Created with easyinvoicepdf.com" line in the footer.',
    },
    {
      question: "Can I add my logo?",
      answer:
        "Yes. Upload a JPEG, PNG or WebP and it appears at the top of the invoice.",
    },
  ],
} as const satisfies Record<SupportedTemplates, readonly AppPageFaqItem[]>;
