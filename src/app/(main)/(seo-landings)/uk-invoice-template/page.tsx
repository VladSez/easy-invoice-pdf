import {
  buildSeoLandingMetadata,
  SeoLandingRoutePage,
} from "@/app/(main)/(seo-landings)/seo-landing-route";

export const generateMetadata = () => {
  return buildSeoLandingMetadata("uk-invoice-template");
};

export default function UkInvoiceTemplatePage() {
  return <SeoLandingRoutePage slug="uk-invoice-template" />;
}
