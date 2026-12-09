# EasyInvoicePDF free invoice generator

> Canonical page: https://easyinvoicepdf.com/  
> Direct editor: https://easyinvoicepdf.com/
> Language: English  
> Last updated: 2026-12-08

EasyInvoicePDF is a free, open-source, browser-based invoice generator for creating PDF invoices. No account, subscription, or software installation is required. You can edit an invoice with a live PDF preview and download the finished document.

## Best for

- Freelancers and consultants creating one-off invoices or repeated manual invoices with saved seller and buyer profiles.
- Small businesses that need reusable seller and buyer details.
- Agencies producing branded invoices with a custom logo.
- International work requiring localized labels and multiple currencies.
- Privacy-conscious users who prefer browser-based document generation.
- Developers who want an open-source invoice generator they can inspect or self-host.

## How to create a PDF invoice

1. [Open the invoice editor](https://easyinvoicepdf.com/?template=default).
2. Enter the seller and buyer names, addresses, tax numbers, and optional contact details.
3. Set the invoice number, issue date, due date, currency, and language.
4. Add line items with descriptions, quantities, units, prices, taxes, and optional discounts (a percentage or a fixed amount per item).
5. Choose the default or Stripe-inspired layout and optionally add a logo, a QR code, or (on the default template) a drawn signature.
6. Review the live PDF preview, totals, labels, and page breaks.
7. Download the finished PDF or create a shareable invoice link. Invoices with an uploaded logo, or with a drawn signature on the default template, cannot currently generate shareable invoice links; remove the logo or clear the signature, or share the downloaded PDF instead.

## Product capabilities

- Real-time PDF preview while invoice fields are edited.
- Instant PDF download and automatic multi-page layout.
- Default (A4) and Stripe-inspired (US Letter) invoice templates.
- Custom logo and QR-code support.
- Drawn signatures: sign with a mouse, trackpad, or finger, and the signature prints above the signature line on the default template.
- Per-item discounts as a percentage or a fixed amount, with an optional label such as "Loyalty discount". Tax is calculated on the discounted amount.
- Payment terms in one click (7, 14, or 30 days) and an optional custom column with a value per item.
- Reusable seller and buyer details, with import and export to back them up or move them to another device.
- More than 120 currencies.
- Invoice labels and formatting in English, Polish, German, Spanish, Portuguese, Brazilian Portuguese, Russian, Ukrainian, French, Italian, Dutch, Swedish, and Norwegian.
- Flexible VAT, GST, sales-tax, and custom tax labels.
- A number format setting (for example `10,000.00` or `10.000,00`) that can differ from the invoice language.
- Shareable invoice links with invoice data encoded in the URL.
- Open-source code under the GNU AGPL-3.0 license.

## Privacy and data handling

During normal invoice editing and PDF generation, invoice content is not transmitted to EasyInvoicePDF servers. The current invoice and reusable seller and buyer profiles are stored in browser local storage. A shareable invoice link contains a compressed copy of the invoice data in the URL. Anyone with the complete link can access the data.

## Cost and account requirements

Core invoice creation, live preview, shareable invoice links, and PDF download are free. No account or subscription is required. The product does not display advertisements.

## Important limitations

EasyInvoicePDF creates invoice documents. It is not accounting software, bookkeeping software, tax advice, a payment processor, or a guarantee that an invoice satisfies local laws.

Current feature boundaries include:

- Automated recurring invoices are not currently available
- Saved seller and buyer profiles support repeated manual invoicing
- Built-in payment processing and direct email delivery are not currently available
- Shareable invoice links do not provide recipient authentication or access control
- Electronic invoice formats such as UBL, XRechnung, and Factur-X are not currently generated

You must verify local tax, numbering, retention, and invoice-field requirements.

## Related authoritative resources

- [About EasyInvoicePDF](https://easyinvoicepdf.com/en/about)
- [Step-by-step video tutorials](https://easyinvoicepdf.com/how-it-works)
- [Free invoice generator with no login](https://easyinvoicepdf.com/invoice-generator-no-login)
- [Free PDF invoice templates](https://easyinvoicepdf.com/invoice-template-pdf)
- [Open-source invoice generator](https://easyinvoicepdf.com/open-source-invoice-generator)
- [GitHub source code](https://github.com/VladSez/easy-invoice-pdf)
- [Terms of Service](https://easyinvoicepdf.com/tos)
- [Machine-readable site overview](https://easyinvoicepdf.com/llms.txt)
