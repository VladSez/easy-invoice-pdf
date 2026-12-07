import {
  buildSeoLandingMetadata,
  SeoLandingRoutePage,
} from "@/app/(main)/(seo-landings)/seo-landing-route";

export const generateMetadata = () => {
  return buildSeoLandingMetadata("us-invoice-template");
};

export default function UsInvoiceTemplatePage() {
  return <SeoLandingRoutePage slug="us-invoice-template" />;
}
