import { Text, View } from "@react-pdf/renderer/lib/react-pdf.browser";

import {
  getBankDetailLabel,
  getPdfLabel,
} from "@/app/(main)/(app)/utils/pdf-labels";
import type { InvoiceData } from "@/app/schema";

import type { STRIPE_TEMPLATE_STYLES } from ".";

export function StripeSellerBuyerInfo({
  invoiceData,
  styles,
}: {
  invoiceData: InvoiceData;
  styles: typeof STRIPE_TEMPLATE_STYLES;
}) {
  const language = invoiceData.language;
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

  return (
    <View
      style={{
        flexDirection: "row",
        marginBottom: 24,
      }}
    >
      {/* Seller info */}
      <View style={{ marginRight: 70, width: "160px" }}>
        <Text style={[styles.fontSize10, styles.fontBold, styles.mb3]}>
          {invoiceData.seller.name}
        </Text>
        <Text style={[styles.fontSize9, styles.mb3]}>
          {invoiceData.seller.address}
        </Text>
        {invoiceData.seller.emailFieldIsVisible ? (
          <Text style={[styles.fontSize9, styles.mb3]}>
            {invoiceData.seller.email}
          </Text>
        ) : null}
        {invoiceData.seller.vatNoFieldIsVisible ? (
          <Text style={[styles.fontSize9, styles.mb3]}>
            {invoiceData.seller.vatNoLabelText}: {invoiceData.seller.vatNo}
          </Text>
        ) : null}
        {invoiceData.seller.accountNumberFieldIsVisible ? (
          <Text style={[styles.fontSize9, styles.mb3]}>
            {accountNumberLabel}: {invoiceData.seller.accountNumber}
          </Text>
        ) : null}
        {invoiceData.seller.swiftBicFieldIsVisible ? (
          <Text style={[styles.fontSize9, styles.mb3]}>
            {swiftBicLabel}: {invoiceData.seller.swiftBic}
          </Text>
        ) : null}

        {invoiceData.seller.notesFieldIsVisible ? (
          <Text style={[styles.fontSize9, styles.mb3]}>
            {invoiceData.seller.notes}
          </Text>
        ) : null}
      </View>

      {/* Buyer info */}
      <View style={{ width: "160px" }}>
        <Text style={[styles.fontSize10, styles.fontBold, styles.mb3]}>
          {getPdfLabel({
            invoiceData: { ...invoiceData, template: "stripe" },
            label: "buyer",
          })}
        </Text>
        <Text style={[styles.fontSize9, styles.mb3]}>
          {invoiceData.buyer.name}
        </Text>
        <Text style={[styles.fontSize9, styles.mb3]}>
          {invoiceData.buyer.address}
        </Text>
        {invoiceData.buyer.emailFieldIsVisible ? (
          <Text style={[styles.fontSize9, styles.mb3]}>
            {invoiceData.buyer.email}
          </Text>
        ) : null}

        {invoiceData.buyer.vatNoFieldIsVisible ? (
          <Text style={[styles.fontSize9, styles.mb3]}>
            {invoiceData.buyer.vatNoLabelText}: {invoiceData.buyer.vatNo}
          </Text>
        ) : null}

        {invoiceData.buyer.notesFieldIsVisible ? (
          <Text style={[styles.fontSize9, styles.mb3]}>
            {invoiceData.buyer.notes}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
