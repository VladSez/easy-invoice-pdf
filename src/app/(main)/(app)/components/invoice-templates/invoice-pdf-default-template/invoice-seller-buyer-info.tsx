import { Text, View } from "@react-pdf/renderer/lib/react-pdf.browser";

import {
  getBankDetailLabel,
  getEmailLabel,
  getPdfLabel,
} from "@/app/(main)/(app)/utils/pdf-labels";
import type { InvoiceData } from "@/app/schema";

import type { PDF_DEFAULT_TEMPLATE_STYLES } from ".";

export function InvoiceSellerBuyerInfo({
  invoiceData,
  styles,
}: {
  invoiceData: InvoiceData;
  styles: typeof PDF_DEFAULT_TEMPLATE_STYLES;
}) {
  const language = invoiceData.language;

  // the user's own headings, or this template's in the PDF language
  const defaultTemplateData = { ...invoiceData, template: "default" } as const;
  const sellerHeading = getPdfLabel({
    invoiceData: defaultTemplateData,
    label: "seller",
  });
  const buyerHeading = getPdfLabel({
    invoiceData: defaultTemplateData,
    label: "buyer",
  });

  // the seller's own bank labels ("IBAN", "Sort code"), or the PDF language's
  const accountNumberLabel = getBankDetailLabel({
    seller: invoiceData.seller,
    language,
    detail: "accountNumber",
  });
  const swiftBicLabel = getBankDetailLabel({
    seller: invoiceData.seller,
    language,
    detail: "swiftBic",
  });

  // the seller's and buyer's own email labels, or the PDF language's
  const sellerEmailLabel = getEmailLabel({
    party: "seller",
    contact: invoiceData.seller,
    language,
  });
  const buyerEmailLabel = getEmailLabel({
    party: "buyer",
    contact: invoiceData.buyer,
    language,
  });

  return (
    <View
      style={{
        display: "flex",
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        maxWidth: "512px",
      }}
    >
      {/* Seller info */}
      <View style={{ width: "280px", marginRight: 25 }}>
        <Text style={styles.subheader}>{sellerHeading}</Text>
        <View>
          <Text style={[styles.fontBold, styles.fontSize10]}>
            {invoiceData?.seller.name}
          </Text>
          <Text style={[styles.boldText, styles.fontSize8]}>
            {invoiceData?.seller.address}
          </Text>

          <View style={{ marginTop: 2 }}>
            {invoiceData.seller.vatNoFieldIsVisible ? (
              <Text style={[styles.fontSize7]}>
                {invoiceData.seller.vatNoLabelText}:{" "}
                <Text style={[styles.boldText, styles.fontSize8]}>
                  {invoiceData?.seller.vatNo}
                </Text>
              </Text>
            ) : null}
            {invoiceData.seller.emailFieldIsVisible ? (
              <Text style={styles.fontSize7}>
                {sellerEmailLabel}:{" "}
                <Text style={[styles.boldText, styles.fontSize8]}>
                  {invoiceData?.seller.email}
                </Text>
              </Text>
            ) : null}
          </View>
        </View>

        <View style={{ marginTop: 10 }}>
          {invoiceData.seller.accountNumberFieldIsVisible ? (
            <Text style={styles.fontSize8}>
              {accountNumberLabel} -{" "}
              <Text style={[styles.boldText, styles.fontSize8]}>
                {invoiceData?.seller.accountNumber}
              </Text>
            </Text>
          ) : null}
          {invoiceData.seller.swiftBicFieldIsVisible ? (
            <Text style={styles.fontSize8}>
              {swiftBicLabel}:{" "}
              <Text style={[styles.boldText, styles.fontSize8]}>
                {invoiceData?.seller.swiftBic}
              </Text>
            </Text>
          ) : null}
          {invoiceData.seller.notesFieldIsVisible &&
          invoiceData?.seller.notes ? (
            <View style={{ marginTop: 10 }}>
              <Text style={[styles.fontSize8]}>
                {invoiceData?.seller.notes}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Buyer info */}
      <View style={{ width: "280px" }}>
        <Text style={styles.subheader}>{buyerHeading}</Text>
        <Text style={[styles.fontBold, styles.fontSize10]}>
          {invoiceData?.buyer.name}
        </Text>
        <Text
          style={[styles.boldText, styles.fontSize8, { maxWidth: "280px" }]}
        >
          {invoiceData?.buyer.address}
        </Text>

        <View style={{ marginTop: 2 }}>
          {invoiceData.buyer.vatNoFieldIsVisible ? (
            <Text style={styles.fontSize7}>
              {invoiceData.buyer.vatNoLabelText}:{" "}
              <Text style={[styles.boldText, styles.fontSize8]}>
                {invoiceData?.buyer.vatNo}
              </Text>
            </Text>
          ) : null}
          {invoiceData.buyer.emailFieldIsVisible ? (
            <Text style={styles.fontSize7}>
              {buyerEmailLabel}:{" "}
              <Text style={[styles.boldText, styles.fontSize8]}>
                {invoiceData?.buyer.email}
              </Text>
            </Text>
          ) : null}
        </View>

        {invoiceData.buyer.notesFieldIsVisible && invoiceData?.buyer.notes ? (
          <View style={{ marginTop: 20 }}>
            <Text style={[styles.fontSize8]}>{invoiceData?.buyer.notes}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
