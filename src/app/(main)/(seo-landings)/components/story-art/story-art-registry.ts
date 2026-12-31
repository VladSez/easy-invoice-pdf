import { CONTRACTOR_STORY_ART } from "./contractor";
import { EXPORT_INVOICE_STORY_ART } from "./export-invoice";
import { FREELANCE_STORY_ART } from "./freelance";
import { GERMAN_STORY_ART } from "./german";
import { GOOGLE_TEMPLATES_STORY_ART } from "./google-templates";
import { INVOICE_TEMPLATE_PDF_STORY_ART } from "./invoice-template-pdf";
import { MULTI_LANGUAGE_STORY_ART } from "./multi-language";
import { NO_LOGIN_STORY_ART } from "./no-login";
import { NORWEGIAN_STORY_ART } from "./norwegian";
import { OFFICE_TEMPLATES_STORY_ART } from "./office-templates";
import { OPEN_SOURCE_STORY_ART } from "./open-source";
import { PROFORMA_STORY_ART } from "./proforma";
import { SPANISH_STORY_ART } from "./spanish";
import { STRIPE_ALTERNATIVE_STORY_ART } from "./stripe-alternative";
import { SWEDISH_STORY_ART } from "./swedish";
import { UK_STORY_ART } from "./uk";
import { US_STORY_ART } from "./us";

/**
 * Every story landing's art module. A new story landing adds its module here once;
 * after that its drawings are added in its own file only.
 */
export const STORY_ART_MODULES = [
  NO_LOGIN_STORY_ART,
  OPEN_SOURCE_STORY_ART,
  EXPORT_INVOICE_STORY_ART,
  MULTI_LANGUAGE_STORY_ART,
  GERMAN_STORY_ART,
  INVOICE_TEMPLATE_PDF_STORY_ART,
  CONTRACTOR_STORY_ART,
  FREELANCE_STORY_ART,
  PROFORMA_STORY_ART,
  SPANISH_STORY_ART,
  SWEDISH_STORY_ART,
  NORWEGIAN_STORY_ART,
  STRIPE_ALTERNATIVE_STORY_ART,
  UK_STORY_ART,
  US_STORY_ART,
  OFFICE_TEMPLATES_STORY_ART,
  GOOGLE_TEMPLATES_STORY_ART,
] as const;

export const STORY_STEP_ART = {
  ...NO_LOGIN_STORY_ART.steps,
  ...OPEN_SOURCE_STORY_ART.steps,
  ...EXPORT_INVOICE_STORY_ART.steps,
  ...MULTI_LANGUAGE_STORY_ART.steps,
  ...GERMAN_STORY_ART.steps,
  ...INVOICE_TEMPLATE_PDF_STORY_ART.steps,
  ...CONTRACTOR_STORY_ART.steps,
  ...FREELANCE_STORY_ART.steps,
  ...PROFORMA_STORY_ART.steps,
  ...SPANISH_STORY_ART.steps,
  ...SWEDISH_STORY_ART.steps,
  ...NORWEGIAN_STORY_ART.steps,
  ...STRIPE_ALTERNATIVE_STORY_ART.steps,
  ...UK_STORY_ART.steps,
  ...US_STORY_ART.steps,
  ...OFFICE_TEMPLATES_STORY_ART.steps,
  ...GOOGLE_TEMPLATES_STORY_ART.steps,
} as const;

export const STORY_HERO_SCENES = {
  ...NO_LOGIN_STORY_ART.heroScenes,
  ...OPEN_SOURCE_STORY_ART.heroScenes,
  ...EXPORT_INVOICE_STORY_ART.heroScenes,
  ...MULTI_LANGUAGE_STORY_ART.heroScenes,
  ...GERMAN_STORY_ART.heroScenes,
  ...INVOICE_TEMPLATE_PDF_STORY_ART.heroScenes,
  ...CONTRACTOR_STORY_ART.heroScenes,
  ...FREELANCE_STORY_ART.heroScenes,
  ...PROFORMA_STORY_ART.heroScenes,
  ...SPANISH_STORY_ART.heroScenes,
  ...SWEDISH_STORY_ART.heroScenes,
  ...NORWEGIAN_STORY_ART.heroScenes,
  ...STRIPE_ALTERNATIVE_STORY_ART.heroScenes,
  ...UK_STORY_ART.heroScenes,
  ...US_STORY_ART.heroScenes,
  ...OFFICE_TEMPLATES_STORY_ART.heroScenes,
  ...GOOGLE_TEMPLATES_STORY_ART.heroScenes,
} as const;

/** Only the Word, Excel and Google Docs landings draw a file instead of the app in their hero. */
export const STORY_HERO_FILE_ART = {
  ...OFFICE_TEMPLATES_STORY_ART.heroFiles,
  ...GOOGLE_TEMPLATES_STORY_ART.heroFiles,
} as const;

export const STORY_FEATURE_ART = {
  ...NO_LOGIN_STORY_ART.features,
  ...OPEN_SOURCE_STORY_ART.features,
  ...EXPORT_INVOICE_STORY_ART.features,
  ...MULTI_LANGUAGE_STORY_ART.features,
  ...GERMAN_STORY_ART.features,
  ...INVOICE_TEMPLATE_PDF_STORY_ART.features,
  ...CONTRACTOR_STORY_ART.features,
  ...FREELANCE_STORY_ART.features,
  ...PROFORMA_STORY_ART.features,
  ...SPANISH_STORY_ART.features,
  ...SWEDISH_STORY_ART.features,
  ...NORWEGIAN_STORY_ART.features,
  ...STRIPE_ALTERNATIVE_STORY_ART.features,
  ...UK_STORY_ART.features,
  ...US_STORY_ART.features,
  ...OFFICE_TEMPLATES_STORY_ART.features,
  ...GOOGLE_TEMPLATES_STORY_ART.features,
} as const;

/** The drawing beside a step, named in a story landing's definition. */
export type SeoStoryStepArt = keyof typeof STORY_STEP_ART;

/** What fills the hero's app window. */
export type SeoStoryHeroScene = keyof typeof STORY_HERO_SCENES;

/** A hero's drawing of a file, in place of the app window. */
export type SeoStoryHeroFileArt = keyof typeof STORY_HERO_FILE_ART;

/** The body of a story landing's own section after the steps. */
export type SeoStoryFeatureArt = keyof typeof STORY_FEATURE_ART;
