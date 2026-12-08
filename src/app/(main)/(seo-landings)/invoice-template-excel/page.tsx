import {
  buildSeoLandingMetadata,
  SeoLandingRoutePage,
} from "@/app/(main)/(seo-landings)/seo-landing-route";

export const generateMetadata = () => {
  return buildSeoLandingMetadata("invoice-template-excel");
};

export default function InvoiceTemplateExcelPage() {
  return <SeoLandingRoutePage slug="invoice-template-excel" />;
}
