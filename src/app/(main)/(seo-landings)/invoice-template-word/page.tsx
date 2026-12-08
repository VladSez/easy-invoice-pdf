import {
  buildSeoLandingMetadata,
  SeoLandingRoutePage,
} from "@/app/(main)/(seo-landings)/seo-landing-route";

export const generateMetadata = () => {
  return buildSeoLandingMetadata("invoice-template-word");
};

export default function InvoiceTemplateWordPage() {
  return <SeoLandingRoutePage slug="invoice-template-word" />;
}
