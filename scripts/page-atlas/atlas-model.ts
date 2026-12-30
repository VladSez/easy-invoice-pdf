/**
 * The page atlas model: every page, every state worth a screenshot, and the user flows
 * that connect them. The capture specs (`capture/*.atlas.ts`) screenshot states by id,
 * and `build-atlas.ts` joins those screenshots with this model into the viewer.
 *
 * A state id is `<page id>/<variant>`. Its screenshot is stored under the same id with
 * the slash swapped for `--`, once per viewport.
 */

export const VIEWPORTS = ["desktop", "phone"] as const;

export type Viewport = (typeof VIEWPORTS)[number];

export const AREAS = {
  onboarding: "Onboarding",
  editor: "Editor",
  parties: "Sellers & buyers",
  items: "Items",
  sharing: "Sharing",
  errors: "Errors",
  templates: "Templates & logo",
  about: "About",
} as const;

type AreaId = keyof typeof AREAS;

interface PageDefinition {
  title: string;
  /** Where the page lives; dialogs name the route they open on. */
  route: string;
  area: AreaId;
}

export const PAGES = {
  editor: { title: "Invoice editor", route: "/", area: "editor" },
  stripe: {
    title: "Invoice editor, Stripe template",
    route: "/stripe-template",
    area: "templates",
  },
  "how-it-works": {
    title: "How it works dialog",
    route: "/ (dialog)",
    area: "onboarding",
  },
  "seller-dialog": {
    title: "Seller dialog",
    route: "/ (dialog)",
    area: "parties",
  },
  "seller-delete": {
    title: "Delete seller alert",
    route: "/ (alert)",
    area: "parties",
  },
  "buyer-dialog": {
    title: "Buyer dialog",
    route: "/ (dialog)",
    area: "parties",
  },
  "buyer-delete": {
    title: "Delete buyer alert",
    route: "/ (alert)",
    area: "parties",
  },
  "item-delete": {
    title: "Delete item alert",
    route: "/ (alert)",
    area: "items",
  },
  import: {
    title: "Import sellers & buyers dialog",
    route: "/ (dialog)",
    area: "parties",
  },
  about: { title: "About page", route: "/[locale]/about", area: "about" },
} as const satisfies Record<string, PageDefinition>;

type PageId = keyof typeof PAGES;

/** The UI locales `/[locale]/about` is served in, see `SUPPORTED_I18N_LOCALES`. */
export const ABOUT_LOCALES = {
  en: "English",
  pl: "Polish",
  nl: "Dutch",
  fr: "French",
  de: "German",
  it: "Italian",
  nb: "Norwegian",
  pt: "Portuguese",
  ru: "Russian",
  es: "Spanish",
  sv: "Swedish",
  uk: "Ukrainian",
} as const;

type AboutLocale = keyof typeof ABOUT_LOCALES;

interface StateDefinition {
  title: string;
  /** Viewports this state exists in; both when omitted. */
  only?: Viewport;
}

const APP_STATES = {
  "editor/loading": { title: "PDF still generating" },
  "editor/default": { title: "Default invoice" },
  "editor/snow": { title: "Snow in December and January" },
  "editor/snow-off": { title: "Snow turned off, header still frozen" },
  "editor/snowman-card": {
    title: "Snowman with the holiday card from its present",
    only: "desktop",
  },
  "editor/snowman-cheer": {
    title: "Snowman holding up the downloaded invoice",
    only: "desktop",
  },
  "editor/snowman-melting": {
    title: "Snowman melting as the snow is turned off",
    only: "desktop",
  },
  "editor/edited": { title: "Edited invoice, PDF regenerated" },
  "editor/seo-content": { title: "About the tool, below the editor" },
  "editor/seo-template-chooser": { title: "Classic or Stripe?" },
  "editor/cta-toast": { title: "Support toast after a download" },
  "editor/mobile-preview": { title: "Preview PDF tab", only: "phone" },
  "editor/seller-saved": { title: "Seller saved and applied" },
  "editor/seller-saved-not-applied": {
    title: "Seller saved, not used on this invoice",
  },
  "editor/seller-updated": { title: "Seller updated" },
  "editor/seller-restored": { title: "Seller restored to default" },
  "editor/seller-deleted": { title: "Seller deleted" },
  "editor/buyer-saved": { title: "Buyer saved and applied" },
  "editor/buyer-deleted": { title: "Buyer deleted" },
  "editor/seller-heading-menu": {
    title: "Rename the seller heading in the PDF",
  },
  "editor/buyer-heading-menu": {
    title: "Rename the buyer heading in the PDF",
  },
  "editor/seller-email-label-menu": {
    title: "Rename the PDF's label for the seller's email",
  },
  "editor/buyer-email-label-menu": {
    title: "Rename the PDF's label for the buyer's email",
  },
  "editor/seller-collapsed": { title: "Seller details collapsed to a card" },
  "editor/seller-collapsed-hidden": {
    title: "Collapsed seller with its email hidden in the PDF",
  },
  "editor/buyer-collapsed-error": {
    title: "Collapsed buyer with its name missing",
  },
  "editor/items": { title: "Invoice items section" },
  "editor/item-collapsed": {
    title: "Single item collapsed to a card",
    only: "desktop",
  },
  "editor/item-new-dialog": { title: "New item dialog" },
  "editor/items-two": { title: "Two items as cards" },
  "editor/item-edit-dialog": { title: "Edit item dialog" },
  "editor/item-discard": { title: "Discard unsaved item changes?" },
  "editor/item-duplicate-dialog": {
    title: "Duplicate item dialog, filled in from the original",
  },
  "editor/item-duplicated": { title: "Item duplicated" },
  "editor/item-discount": { title: "Item with a discount" },
  "editor/item-discount-error": { title: "Discount above 100%" },
  "editor/item-deleted": { title: "Item removed" },
  "editor/gross-heading-menu": {
    title: "Rename the gross amount column",
  },
  "editor/gross-heading-renamed": {
    title: "Gross amount column renamed in the PDF",
  },
  "editor/name-heading-menu": {
    title: "Rename the name column",
  },
  "editor/net-heading-menu": {
    title: "Rename the net amount column",
  },
  "editor/vat-heading-menu": {
    title: "Rename the VAT amount column",
  },
  "editor/pdf-options-dialog": {
    title: "Show in PDF: rename the number column and summary table",
  },
  "editor/pdf-options-renamed": {
    title: "Number column and summary total renamed in the PDF",
  },
  "editor/tax-label-custom": {
    title: "Tax label renamed to GST",
  },
  "editor/custom-column": { title: "Custom column named on item 1" },
  "editor/custom-column-second": {
    title: "Custom column value on item 2",
  },
  "editor/custom-column-another": {
    title: "Second custom column added",
  },
  "editor/custom-columns-three": {
    title: "Three custom columns, the most an invoice takes",
  },
  "editor/custom-column-name-too-long": {
    title: "Column name over 30 characters",
  },
  "editor/closing": { title: "Totals, notes, payment and signatures" },
  "editor/closing-qr": { title: "QR code added" },
  "editor/total-label-menu": {
    title: "Rename the PDF's label for the amount to pay",
  },
  "editor/due-date-label-menu": {
    title: "Rename the PDF's label for the due date",
  },
  "editor/signature-drawn": { title: "Signature drawn" },
  "editor/validation-error": { title: "Seller name missing" },
  "editor/validation-fixed": { title: "Seller name filled in again" },
  "editor/link-copied": { title: "Share link copied" },
  "editor/shared": { title: "Opened from a share link" },
  "editor/shared-edited": { title: "Shared invoice edited" },
  "editor/share-blocked-logo": { title: "Sharing blocked by a logo" },
  "editor/share-blocked-signature": {
    title: "Sharing blocked by a drawn signature",
  },
  "editor/share-too-large": { title: "Invoice too large to share" },
  "editor/corrupt-link": { title: "Corrupted share link" },
  "editor/corrupt-link-cleared": { title: "Corrupted link cleared by an edit" },
  "editor/saved-invoice-unreadable": { title: "Saved invoice unreadable" },
  "editor/pdf-error": { title: "PDF generation failed" },
  "editor/stale-dates": { title: "Dates out of date" },
  "editor/stale-dates-one-fixed": { title: "Date of issue fixed" },
  "editor/dates-updated": { title: "All dates updated" },
  "editor/logo": { title: "Logo uploaded" },
  "editor/logo-invalid": { title: "Logo file rejected" },
  "editor/logo-removed": { title: "Logo removed" },
  "editor/contacts-saved": { title: "Saved sellers and buyers" },
  "editor/backup-menu": { title: "Import or export menu" },
  "editor/contacts-exported": { title: "Sellers & buyers exported" },
  "editor/contacts-imported": { title: "Sellers & buyers imported" },
  "stripe/default": { title: "Stripe template" },
  "stripe/indigo": { title: "Indigo top line" },
  "stripe/totals": { title: "Totals: subtotal, tax and amount due" },
  "stripe/totals-rows-dialog": {
    title: "Edit rows: rename and pick the totals rows",
  },
  "stripe/totals-rows-hidden": { title: "Repeated totals rows left out" },
  "stripe/invoice-number-label-menu": {
    title: "Rename the PDF's label for the invoice number",
  },
  "stripe/amount-heading-menu": {
    title: "Rename the Amount column",
  },
  "stripe/seo-content": { title: "About the template, below the editor" },
  "stripe/seo-template-chooser": { title: "Stripe or classic?" },
  "stripe/seo-template-parts": {
    title: "What's on the Stripe invoice template",
  },
  "stripe/custom-column": { title: "Custom column on the Stripe template" },
  "stripe/custom-columns-three": {
    title: "Three custom columns on the Stripe template",
  },
  "how-it-works/default": { title: "Video dialog" },
  "seller-dialog/empty": { title: "New seller, empty" },
  "seller-dialog/filled": { title: "New seller, filled in" },
  "seller-dialog/discard-confirm": { title: "Discard unsaved changes?" },
  "seller-dialog/edit": { title: "Edit a saved seller" },
  "seller-dialog/duplicate-name": { title: "Name already taken" },
  "seller-delete/confirm": { title: "Delete seller?" },
  "buyer-dialog/empty": { title: "New buyer, empty" },
  "buyer-dialog/filled": { title: "New buyer, filled in" },
  "buyer-delete/confirm": { title: "Delete buyer?" },
  "item-delete/confirm": { title: "Delete item 2?" },
  "import/choose-file": { title: "Choose a backup file" },
  "import/review": { title: "Review import" },
  "import/nothing-new": { title: "Nothing new to import" },
  "import/invalid-file": { title: "File can't be imported" },
  "about/language-menu": { title: "Language menu", only: "desktop" },
  "about/mobile-menu": { title: "Mobile menu sheet", only: "phone" },
} as const satisfies Record<`${PageId}/${string}`, StateDefinition>;

const ABOUT_LOCALE_STATES = Object.fromEntries(
  Object.entries(ABOUT_LOCALES).map(([locale, language]) => {
    return [`about/${locale}`, { title: `/${locale}/about, ${language}` }];
  }),
) as Record<`about/${AboutLocale}`, StateDefinition>;

export const STATES: Record<StateId, StateDefinition> = {
  ...APP_STATES,
  ...ABOUT_LOCALE_STATES,
};

export type StateId = keyof typeof APP_STATES | `about/${AboutLocale}`;

/**
 * One step of a flow. Children are the steps the user can take next, so a step with
 * several children is a branch. The same state can appear in several places.
 */
interface FlowStep {
  state: StateId;
  /** The action that leads here from the parent step (or into the flow, on a root). */
  via?: string;
  next?: FlowStep[];
}

interface FlowDefinition {
  id: string;
  title: string;
  area: AreaId;
  summary: string;
  /** Viewports the flow exists in; both when omitted. */
  only?: Viewport;
  /** Each root starts its own path through the flow. */
  roots: FlowStep[];
}

export const FLOWS = [
  {
    id: "how-it-works",
    title: "How it works",
    area: "onboarding",
    summary: "The header's How it works button opens the walkthrough videos.",
    roots: [
      {
        state: "how-it-works/default",
        via: "How it works in the header",
        next: [{ state: "editor/default", via: "Close" }],
      },
    ],
  },
  {
    id: "winter-snow",
    title: "Winter snow",
    area: "editor",
    summary:
      "In December and January it snows around the card, with a snowman in a Santa hat standing on the PDF preview (on a phone, no snowman, and the snow falls behind the header). The title is iced over, the Star on GitHub button is a block of ice, and the star count button in the corner has snow settled along its bottom and a Santa hat on its logo. Until January 6 a Christmas tree with twinkling lights stands after the title, except on phones under 360px. The round snow globe next to the star count has a snowman and falling snow inside; clicking it hides only the snowflakes, also those in the globe, and the snowman. It comes when the page loads and when they are turned on again, and each time another way, with a way of leaving to match: it jumps up out of the snow and melts into a puddle, parachutes in and floats off with a balloon, peeks out and waves goodbye, bursts out of a snowdrift and is blown away by the wind, is built from snowballs and falls apart, or springs out of a gift box and goes back in. It also comes on a sled, off Santa's sleigh or out of a cannon, and leaves in one of the same ways. For about a minute after it came it does one animation after another, with ever longer pauses. When the cursor is near, its eyes follow it, and it waves once when the cursor comes close. The snowman brings one present a winter, which the browser remembers once it is opened: the first click makes a tiny snowman spring out of it before the holiday card, the next click, or 10 seconds, puts the card away, and each click after that plays another animation. Between rounds of its routine it peeks into the present, catches a snowflake on its nose, chases the present as it runs off or tosses a snowball; once the present is gone, it plays the same animations as for a click, in turn: a tiny snowman, a rabbit and a penguin come by, it drinks cocoa, dances with a string of lights, skates, and plays with the snow, and from December 31 to January 6 it first sends up a rocket that writes the new year in the sky. None of it shows if the visitor asked for less motion.",
    roots: [
      {
        state: "editor/snow",
        via: "Open / in December or January",
        next: [
          {
            state: "editor/snowman-card",
            via: "Click the snowman with a present",
          },
          { state: "editor/snowman-cheer", via: "Download PDF" },
          {
            state: "editor/snowman-melting",
            via: "Hide snow and snowman, right after the click",
          },
          { state: "editor/snow-off", via: "Hide snow and snowman" },
        ],
      },
    ],
  },
  {
    id: "edit-download",
    title: "Edit and download",
    area: "editor",
    summary:
      "Edits are debounced by 500ms, then the PDF re-renders. The support toast appears 2.5s after a download, at most once a day.",
    roots: [
      {
        state: "editor/loading",
        via: "Open /",
        next: [
          {
            state: "editor/default",
            via: "PDF ready",
            next: [
              {
                state: "editor/seo-content",
                via: "Scroll below the editor",
                next: [
                  {
                    state: "editor/seo-template-chooser",
                    via: "Scroll to Classic or Stripe?",
                  },
                ],
              },
              {
                state: "editor/edited",
                via: "Edit the seller name",
                next: [{ state: "editor/cta-toast", via: "Download PDF" }],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "mobile-tabs",
    title: "Edit and preview on a phone",
    area: "editor",
    summary:
      "Below 1024px the form and the PDF are two tabs in the bottom dock. Switching tabs flushes pending edits at once.",
    only: "phone",
    roots: [
      {
        state: "editor/default",
        via: "Open /",
        next: [
          {
            state: "editor/mobile-preview",
            via: "Preview PDF",
            next: [{ state: "editor/default", via: "Edit Invoice" }],
          },
        ],
      },
    ],
  },
  {
    id: "new-seller",
    title: "Save a new seller",
    area: "parties",
    summary:
      "Saved sellers live in localStorage. Leaving a dirty dialog asks before throwing the changes away. The PDF's Seller heading and the email's label can be renamed.",
    roots: [
      {
        state: "editor/default",
        next: [
          {
            state: "editor/seller-heading-menu",
            via: "Pencil on the Seller heading",
          },
          {
            state: "editor/seller-email-label-menu",
            via: "Pencil on the seller's Email",
          },
          {
            state: "seller-dialog/empty",
            via: "New Seller",
            next: [
              {
                state: "seller-dialog/filled",
                via: "Fill in the seller",
                next: [
                  { state: "editor/seller-saved", via: "Save Seller" },
                  {
                    state: "editor/seller-saved-not-applied",
                    via: "Untick Use on this invoice, save",
                  },
                  {
                    state: "seller-dialog/discard-confirm",
                    via: "Cancel",
                    next: [
                      { state: "seller-dialog/filled", via: "Keep editing" },
                      { state: "editor/default", via: "Discard changes" },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "manage-seller",
    title: "Manage a saved seller",
    area: "parties",
    summary:
      "Editing, unselecting and deleting a seller that is already saved and applied to the invoice.",
    roots: [
      {
        state: "editor/seller-saved",
        next: [
          {
            state: "seller-dialog/edit",
            via: "Edit seller",
            next: [{ state: "editor/seller-updated", via: "Save Seller" }],
          },
          {
            state: "editor/seller-restored",
            via: "Select No seller selected",
          },
          {
            state: "seller-delete/confirm",
            via: "Delete seller",
            next: [{ state: "editor/seller-deleted", via: "Delete" }],
          },
          {
            state: "seller-dialog/duplicate-name",
            via: "New Seller with the same name, save",
          },
        ],
      },
    ],
  },
  {
    id: "collapse-parties",
    title: "Collapse the seller and buyer details",
    area: "parties",
    summary:
      "Collapse, above the first field and after the last, folds them to a card with every filled-in detail, separately for the seller and the buyer, and the browser remembers it. Expand opens them again. The card lists what needs fixing and marks what the PDF leaves out. A saved seller or buyer always shows as this card, with Edit and Delete in place of Expand.",
    roots: [
      {
        state: "editor/default",
        next: [
          {
            state: "editor/seller-collapsed",
            via: "Collapse on Seller details",
          },
          {
            state: "editor/seller-collapsed-hidden",
            via: "Turn off the email's In PDF switch, then Collapse",
          },
          {
            state: "editor/buyer-collapsed-error",
            via: "Clear the buyer name, then Collapse on Buyer details",
          },
        ],
      },
    ],
  },
  {
    id: "buyer",
    title: "Save and delete a buyer",
    area: "parties",
    summary:
      "Buyers work like sellers, without bank details. Edit, restore and the discard prompt behave the same way. The PDF's Buyer heading and the email's label can be renamed.",
    roots: [
      {
        state: "editor/default",
        next: [
          {
            state: "editor/buyer-heading-menu",
            via: "Pencil on the Buyer heading",
          },
          {
            state: "editor/buyer-email-label-menu",
            via: "Pencil on the buyer's Email",
          },
          {
            state: "buyer-dialog/empty",
            via: "New Buyer",
            next: [
              {
                state: "buyer-dialog/filled",
                via: "Fill in the buyer",
                next: [
                  {
                    state: "editor/buyer-saved",
                    via: "Save Buyer",
                    next: [
                      {
                        state: "buyer-delete/confirm",
                        via: "Delete buyer",
                        next: [
                          { state: "editor/buyer-deleted", via: "Delete" },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "items",
    title: "Items and discounts",
    area: "items",
    summary:
      "One item on desktop is edited in the form, where Collapse folds it to a card and Expand opens it again; with more items, and always on a phone, each is a card edited in a dialog. Each item can carry a percentage or fixed discount, applied before tax. Every item column can be renamed for the PDF, the tax label included. Edit on the Show in PDF row, under Add invoice item, hides or renames the number column and the summary table. Deleting an item asks first, and the last one left stays a card.",
    roots: [
      {
        state: "editor/items",
        next: [
          { state: "editor/item-collapsed", via: "Collapse on the item" },
          {
            state: "editor/item-discount",
            via: "Add discount, 10%",
            next: [
              {
                state: "editor/item-discount-error",
                via: "Discount value 150",
              },
            ],
          },
          {
            state: "editor/tax-label-custom",
            via: "Pencil on VAT rate, GST",
          },
          {
            state: "editor/pdf-options-dialog",
            via: "Edit on the Show in PDF row under Add invoice item",
            next: [
              {
                state: "editor/pdf-options-renamed",
                via: "Number heading #, Total row Sum, Done",
              },
            ],
          },
          {
            state: "editor/name-heading-menu",
            via: "Pencil on Name",
          },
          {
            state: "editor/net-heading-menu",
            via: "Pencil on Net amount",
          },
          {
            state: "editor/vat-heading-menu",
            via: "Pencil on VAT amount",
          },
          {
            state: "editor/gross-heading-menu",
            via: "Pencil on Gross amount",
            next: [
              {
                state: "editor/gross-heading-renamed",
                via: "Amount incl. VAT, Done",
              },
            ],
          },
          {
            state: "editor/item-new-dialog",
            via: "Add invoice item",
            next: [
              {
                state: "editor/items-two",
                via: "Fill it in, Add item",
                next: [
                  {
                    state: "editor/item-edit-dialog",
                    via: "Edit on item 2's card",
                    next: [
                      {
                        state: "editor/item-discard",
                        via: "Change the price, Cancel",
                      },
                    ],
                  },
                  {
                    state: "editor/item-duplicate-dialog",
                    via: "Duplicate on item 2's card",
                    next: [
                      { state: "editor/item-duplicated", via: "Add item" },
                    ],
                  },
                  {
                    state: "item-delete/confirm",
                    via: "Delete Invoice Item 2",
                    next: [
                      { state: "editor/item-deleted", via: "Delete Item 2" },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "custom-column",
    title: "Custom column",
    area: "items",
    summary:
      'Up to three columns the user names (a project code, a SKU, a PO line), the first in place of Type of GTU: each named once on its first card, then a value per item. Once every column has a name, "+ Custom column" adds another. Both templates print them, wrapping long values inside their cells; an unnamed first column prints "Type of GTU".',
    roots: [
      {
        state: "editor/items",
        next: [
          {
            state: "editor/custom-column",
            via: "Add custom column, name it Project code",
            next: [
              {
                state: "editor/custom-column-second",
                via: "Add invoice item, then + Project code",
                next: [
                  { state: "stripe/custom-column", via: "Template: Stripe" },
                ],
              },
              {
                state: "editor/custom-column-another",
                via: "+ Custom column",
                next: [
                  {
                    state: "editor/custom-columns-three",
                    via: "Name it SKU, then + Custom column for PO line",
                    next: [
                      {
                        state: "editor/custom-column-name-too-long",
                        via: "Type a name over 30 characters",
                      },
                      {
                        state: "stripe/custom-columns-three",
                        via: "Template: Stripe",
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "closing",
    title: "Below the items",
    area: "items",
    summary:
      "The totals, the notes, then the PDF's optional footer parts: payment method, QR code and signatures, each behind a pill until added. The total's and the due date's PDF labels can be renamed.",
    roots: [
      {
        state: "editor/closing",
        next: [
          { state: "editor/closing-qr", via: "Add QR code" },
          { state: "editor/total-label-menu", via: "Pencil on Total" },
          {
            state: "editor/due-date-label-menu",
            via: "Pencil on Payment due",
          },
          {
            state: "editor/signature-drawn",
            via: "Draw an Issued by signature",
          },
        ],
      },
    ],
  },
  {
    id: "validation",
    title: "Validation errors",
    area: "editor",
    summary:
      "A required field left empty shows inline and in a toast listing every error; the PDF keeps its last valid version.",
    roots: [
      {
        state: "editor/default",
        next: [
          {
            state: "editor/validation-error",
            via: "Clear the seller name",
            next: [
              { state: "editor/validation-fixed", via: "Type a seller name" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "share-link",
    title: "Share a link",
    area: "sharing",
    summary:
      "Get link compresses the invoice into ?data=. Logos and drawn signatures never fit in a URL, and URLs over 4096 characters are refused.",
    roots: [
      {
        state: "editor/default",
        next: [
          {
            state: "editor/link-copied",
            via: "Get link",
            next: [
              {
                state: "editor/shared",
                via: "Open the link",
                next: [
                  { state: "editor/shared-edited", via: "Edit any field" },
                ],
              },
            ],
          },
          { state: "editor/share-blocked-logo", via: "Get link with a logo" },
          {
            state: "editor/share-blocked-signature",
            via: "Get link with a drawn signature",
          },
          {
            state: "editor/share-too-large",
            via: "Get link with 24 long items",
          },
        ],
      },
    ],
  },
  {
    id: "errors",
    title: "Broken links and errors",
    area: "errors",
    summary:
      "What happens when a share link, the saved invoice or the PDF renderer fails.",
    roots: [
      {
        state: "editor/corrupt-link",
        via: "Open /?data=invalid",
        next: [
          { state: "editor/default", via: "Clear URL" },
          { state: "editor/corrupt-link-cleared", via: "Edit any field" },
        ],
      },
      {
        state: "editor/saved-invoice-unreadable",
        via: "Open / with broken saved data",
      },
      { state: "editor/pdf-error", via: "Open / with fonts failing to load" },
    ],
  },
  {
    id: "stale-dates",
    title: "Out-of-date dates",
    area: "editor",
    summary:
      "Reusing last month's invoice flags the issue date, service period, invoice number and due date, one by one or all at once.",
    roots: [
      {
        state: "editor/stale-dates",
        via: "Open last month's invoice",
        next: [
          {
            state: "editor/stale-dates-one-fixed",
            via: "Set date of issue to today",
            next: [{ state: "editor/dates-updated", via: "Update all" }],
          },
        ],
      },
    ],
  },
  {
    id: "template-logo",
    title: "Template and logo",
    area: "templates",
    summary:
      "The Stripe template lives at /stripe-template and adds a top line color. Its invoice number label and Amount column can be renamed, and each row of its totals renamed or left out. Logos are JPEG, PNG or WebP under 3MB.",
    roots: [
      {
        state: "editor/default",
        next: [
          {
            state: "stripe/default",
            via: "Template: Stripe",
            next: [
              { state: "stripe/indigo", via: "Top line color: Indigo" },
              {
                state: "stripe/invoice-number-label-menu",
                via: "Pencil on Invoice number",
              },
              {
                state: "stripe/amount-heading-menu",
                via: "Pencil on Amount column in the PDF",
              },
              {
                state: "stripe/totals",
                via: "Give an item a VAT rate, scroll to the totals",
                next: [
                  {
                    state: "stripe/totals-rows-dialog",
                    via: "Edit rows",
                    next: [
                      {
                        state: "stripe/totals-rows-hidden",
                        via: "Switch off Total excluding tax and Total, Done",
                      },
                    ],
                  },
                ],
              },
              {
                state: "stripe/seo-content",
                via: "Open /stripe-template, scroll below the editor",
                next: [
                  {
                    state: "stripe/seo-template-parts",
                    via: "Scroll to What's on the Stripe invoice template",
                    next: [
                      {
                        state: "stripe/seo-template-chooser",
                        via: "Scroll to Stripe or classic?",
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            state: "editor/logo",
            via: "Upload a logo",
            next: [{ state: "editor/logo-removed", via: "Remove logo" }],
          },
          { state: "editor/logo-invalid", via: "Upload a text file" },
        ],
      },
    ],
  },
  {
    id: "contacts-backup",
    title: "Back up sellers & buyers",
    area: "parties",
    summary:
      "Saved sellers and buyers export to a JSON file and import back, skipping ones already saved.",
    roots: [
      {
        state: "editor/contacts-saved",
        next: [
          {
            state: "editor/backup-menu",
            via: "Import or export",
            next: [
              {
                state: "editor/contacts-exported",
                via: "Export sellers & buyers",
              },
              {
                state: "import/choose-file",
                via: "Import from file…",
                next: [
                  {
                    state: "import/review",
                    via: "Choose a backup from another browser",
                    next: [
                      {
                        state: "editor/contacts-imported",
                        via: "Import 1 seller and 1 buyer",
                      },
                    ],
                  },
                  {
                    state: "import/nothing-new",
                    via: "Choose a backup already imported",
                  },
                  { state: "import/invalid-file", via: "Choose a broken file" },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "about-language",
    title: "About page languages",
    area: "about",
    summary:
      "The about page is translated into 12 languages. Desktop switches from the header; phones go through the menu sheet.",
    roots: [
      {
        state: "about/en",
        via: "Open /en/about",
        next: [
          {
            state: "about/language-menu",
            via: "Switch language",
            next: [{ state: "about/fr", via: "Français" }],
          },
          { state: "about/mobile-menu", via: "Open menu" },
        ],
      },
    ],
  },
] as const satisfies readonly FlowDefinition[];

export function getPageId(stateId: StateId) {
  return stateId.slice(0, stateId.indexOf("/")) as PageId;
}

export function getShotFileName(stateId: StateId) {
  return `${stateId.replace("/", "--")}.jpg`;
}
