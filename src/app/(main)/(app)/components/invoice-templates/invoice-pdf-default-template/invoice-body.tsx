import { Image, Text, View } from "@react-pdf/renderer/lib/react-pdf.browser";
import dayjs from "dayjs";

import { InvoiceQRCode } from "@/app/(main)/(app)/components/invoice-templates/common/invoice-qr-code";
import { getPdfLabel } from "@/app/(main)/(app)/utils/pdf-labels";
import { type InvoiceData, resolveNumberFormatLocale } from "@/app/schema";

import type { PDF_DEFAULT_TEMPLATE_STYLES } from ".";
import { formatAmountChunks } from "../../../utils/format-amount";
import { InvoiceFooter } from "./invoice-footer";
import { InvoiceHeader } from "./invoice-header";
import { InvoiceItemsTable } from "./invoice-items-table";
import { InvoicePaymentInfo } from "./invoice-payment-info";
import { InvoicePaymentTotals } from "./invoice-payment-totals";
import { InvoiceSellerBuyerInfo } from "./invoice-seller-buyer-info";
import { InvoiceVATSummaryTable } from "./invoice-vat-summary-table";
import "dayjs/locale/en";
import "dayjs/locale/pl";
import "dayjs/locale/de";
import "dayjs/locale/es";
import "dayjs/locale/pt";
import "dayjs/locale/ru";
import "dayjs/locale/uk";
import "dayjs/locale/fr";
import "dayjs/locale/it";
import "dayjs/locale/nl";

export const InvoiceBody = ({
  invoiceData,
  styles,
  shouldLocaliseDates = true,
  qrCodeDataUrl = "",
}: {
  invoiceData: InvoiceData;
  styles: typeof PDF_DEFAULT_TEMPLATE_STYLES;
  shouldLocaliseDates?: boolean;
  qrCodeDataUrl?: string;
}) => {
  const language = invoiceData.language;

  if (shouldLocaliseDates) {
    dayjs.locale(language);
  }

  const invoiceTotal = invoiceData?.total;

  const invoiceTotalChunks = formatAmountChunks({
    amount: invoiceTotal,
    numberFormatLocale: resolveNumberFormatLocale(invoiceData),
  });

  // The VAT summary prints the total into a 69pt cell and takes the pieces; every other
  // place prints it into running text and takes them joined back up
  const formattedInvoiceTotal = invoiceTotalChunks.join("");

  const signatureSectionIsVisible =
    invoiceData.personAuthorizedToReceiveFieldIsVisible ||
    invoiceData.personAuthorizedToIssueFieldIsVisible;

  const vatTableSummaryIsVisible = invoiceData.vatTableSummaryIsVisible;

  const isQrCodeVisible =
    invoiceData?.qrCodeIsVisible && qrCodeDataUrl && qrCodeDataUrl.length > 0;

  return (
    <>
      <InvoiceHeader invoiceData={invoiceData} styles={styles} />
      <InvoiceSellerBuyerInfo invoiceData={invoiceData} styles={styles} />

      <InvoiceItemsTable
        invoiceData={invoiceData}
        formattedInvoiceTotal={formattedInvoiceTotal}
        styles={styles}
      />

      {/* The gap under the items table lives here, not as the table's marginBottom: react-pdf
          counts a bottom margin as "presence" the node needs on the page, so a table that ends
          within 5pt of the page bottom was moved whole to the next page */}
      <View
        style={{
          display: "flex",
          flexDirection: "row",
          justifyContent: "space-between",
          marginTop: 5,
        }}
      >
        <View style={{ width: "50%" }}>
          {/** Payment date and payment method fields */}
          <InvoicePaymentInfo invoiceData={invoiceData} styles={styles} />
        </View>

        {vatTableSummaryIsVisible ? (
          <View style={{ width: "50%" }}>
            <InvoiceVATSummaryTable
              invoiceData={invoiceData}
              invoiceTotalChunks={invoiceTotalChunks}
              styles={styles}
            />
          </View>
        ) : null}
      </View>

      {/** To pay, paid, left to pay and amount in words fields */}
      <View
        style={{ marginTop: vatTableSummaryIsVisible ? 0 : 15 }}
        wrap={false}
        minPresenceAhead={50}
      >
        <InvoicePaymentTotals
          invoiceData={invoiceData}
          formattedInvoiceTotal={formattedInvoiceTotal}
          styles={styles}
        />
      </View>

      {/* Signature section */}
      {signatureSectionIsVisible ? (
        <View
          style={styles.signatureSection}
          wrap={false}
          minPresenceAhead={50}
        >
          {invoiceData.personAuthorizedToReceiveFieldIsVisible ? (
            <View style={styles.signatureColumn}>
              {invoiceData.personAuthorizedToReceiveSignature ? (
                <DrawnSignature
                  src={invoiceData.personAuthorizedToReceiveSignature}
                  hasNameBelow={Boolean(
                    invoiceData.personAuthorizedToReceiveName,
                  )}
                />
              ) : null}
              {invoiceData.personAuthorizedToReceiveName ? (
                <Text style={[styles.signatureText, { marginTop: -13 }]}>
                  {invoiceData.personAuthorizedToReceiveName}
                </Text>
              ) : null}
              <View style={styles.signatureLine} />
              <Text style={styles.signatureText}>
                {getPdfLabel({
                  invoiceData,
                  label: "personAuthorizedToReceive",
                })}
              </Text>
            </View>
          ) : null}
          {invoiceData.personAuthorizedToIssueFieldIsVisible ? (
            <View style={styles.signatureColumn}>
              {invoiceData.personAuthorizedToIssueSignature ? (
                <DrawnSignature
                  src={invoiceData.personAuthorizedToIssueSignature}
                  hasNameBelow={Boolean(
                    invoiceData.personAuthorizedToIssueName,
                  )}
                />
              ) : null}
              {invoiceData.personAuthorizedToIssueName ? (
                <Text style={[styles.signatureText, { marginTop: -13 }]}>
                  {invoiceData.personAuthorizedToIssueName}
                </Text>
              ) : null}
              <View style={styles.signatureLine} />
              <Text style={styles.signatureText}>
                {getPdfLabel({
                  invoiceData,
                  label: "personAuthorizedToIssue",
                })}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Notes */}
      {invoiceData.notesFieldIsVisible ? (
        <View style={{ marginTop: 10 }}>
          <Text style={styles.fontSize8}>{invoiceData?.notes}</Text>
        </View>
      ) : null}

      {/* QR Code - centered below notes */}
      {isQrCodeVisible ? (
        <InvoiceQRCode
          qrCodeDataUrl={qrCodeDataUrl}
          description={invoiceData.qrCodeDescription}
        />
      ) : null}

      {/* Footer  */}
      <InvoiceFooter invoiceData={invoiceData} styles={styles} />
    </>
  );
};

/** How tall a drawn signature prints, in points. */
const SIGNATURE_HEIGHT = 40;

/**
 * A drawn signature, sitting just above the name (or the line, when there is no name). It is
 * positioned absolutely in the space above the section, so signing never moves the layout.
 */
function DrawnSignature({ src, hasNameBelow }: DrawnSignatureProps) {
  // the name is pulled 13pt above the line, see the signature columns above
  const bottomOfSignature = hasNameBelow ? -13 : -2;

  return (
    // react-pdf images take no alt: the PDF has no accessible image text to give
    // eslint-disable-next-line jsx-a11y/alt-text
    <Image
      src={src}
      style={{
        position: "absolute",
        top: bottomOfSignature - SIGNATURE_HEIGHT,
        left: 0,
        right: 0,
        height: SIGNATURE_HEIGHT,
        objectFit: "contain",
      }}
    />
  );
}

interface DrawnSignatureProps {
  /** The signature as a PNG data URL. */
  src: string;
  /** A printed name sits between the signature and the line. */
  hasNameBelow: boolean;
}
