import {
  buildSeoLandingMetadata,
  SeoLandingRoutePage,
} from "@/app/(main)/(seo-landings)/seo-landing-route";

export const generateMetadata = () => {
  return buildSeoLandingMetadata("invoice-template-google-docs");
};

export default function InvoiceTemplateGoogleDocsPage() {
  return <SeoLandingRoutePage slug="invoice-template-google-docs" />;
}
