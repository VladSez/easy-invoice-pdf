import { createEnv } from "@t3-oss/env-nextjs";
import * as z from "zod";

export const env = createEnv({
  server: {
    AUTH_TOKEN: z.string(),

    RESEND_API_KEY: z.string(),

    UPSTASH_REDIS_REST_URL: z.string(),
    UPSTASH_REDIS_REST_TOKEN: z.string(),

    TELEGRAM_BOT_TOKEN: z.string(),
    TELEGRAM_CHAT_ID: z.string(),
    // The `secret_token` the webhook is registered with (Telegram allows A-Z, a-z, 0-9, _ and -)
    TELEGRAM_WEBHOOK_SECRET: z.string().regex(/^[\w-]{32,256}$/),

    SELLER_NAME: z.string(),
    SELLER_ADDRESS: z.string(),
    SELLER_VAT_NO: z.string(),
    SELLER_EMAIL: z.email(),
    SELLER_ACCOUNT_NUMBER: z.string(),
    SELLER_SWIFT_BIC: z.string(),

    BUYER_NAME: z.string(),
    BUYER_ADDRESS: z.string(),
    BUYER_VAT_NO: z.string(),
    BUYER_EMAIL: z.email(),

    INVOICE_NET_PRICE: z.string(),
    INVOICE_EMAIL_RECIPIENT: z.email(),
    INVOICE_EMAIL_COMPANY_TO: z.email(),

    GOOGLE_DRIVE_PARENT_FOLDER_ID: z.string(),
    GOOGLE_DRIVE_CLIENT_EMAIL: z.email(),
    GOOGLE_DRIVE_PRIVATE_KEY: z.string(),

    GITHUB_TOKEN: z.string(),
  },
  client: {
    NEXT_PUBLIC_SENTRY_DSN: z.string(),
    // Umami website id, used by the analytics script in `root-document.tsx`
    NEXT_PUBLIC_UMAMI_WEBSITE_ID: z.string(),
    // PostHog project API key (EU Cloud), used by `instrumentation-client.ts`
    NEXT_PUBLIC_POSTHOG_KEY: z.string(),
  },
  // If you're using Next.js < 13.4.4, you'll need to specify the runtimeEnv manually
  runtimeEnv: {
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
    NEXT_PUBLIC_UMAMI_WEBSITE_ID: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID,
    NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,

    AUTH_TOKEN: process.env.AUTH_TOKEN,

    RESEND_API_KEY: process.env.RESEND_API_KEY,

    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,

    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
    TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID,
    TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET,

    SELLER_NAME: process.env.SELLER_NAME,
    SELLER_ADDRESS: process.env.SELLER_ADDRESS,
    SELLER_VAT_NO: process.env.SELLER_VAT_NO,
    SELLER_EMAIL: process.env.SELLER_EMAIL,
    SELLER_ACCOUNT_NUMBER: process.env.SELLER_ACCOUNT_NUMBER,
    SELLER_SWIFT_BIC: process.env.SELLER_SWIFT_BIC,

    BUYER_NAME: process.env.BUYER_NAME,
    BUYER_ADDRESS: process.env.BUYER_ADDRESS,
    BUYER_VAT_NO: process.env.BUYER_VAT_NO,
    BUYER_EMAIL: process.env.BUYER_EMAIL,

    INVOICE_NET_PRICE: process.env.INVOICE_NET_PRICE,
    INVOICE_EMAIL_RECIPIENT: process.env.INVOICE_EMAIL_RECIPIENT,
    INVOICE_EMAIL_COMPANY_TO: process.env.INVOICE_EMAIL_COMPANY_TO,

    GOOGLE_DRIVE_PARENT_FOLDER_ID: process.env.GOOGLE_DRIVE_PARENT_FOLDER_ID,
    GOOGLE_DRIVE_CLIENT_EMAIL: process.env.GOOGLE_DRIVE_CLIENT_EMAIL,
    GOOGLE_DRIVE_PRIVATE_KEY: process.env.GOOGLE_DRIVE_PRIVATE_KEY,

    GITHUB_TOKEN: process.env.GITHUB_TOKEN,
  },
  // `next typegen` (used by `pnpm type-check` and `pnpm lint`) loads next.config.mjs,
  // which imports this file. CI runs those jobs without runtime secrets, so they set
  // SKIP_ENV_VALIDATION=true. Never set it for `next build` / `next dev`.
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  // emptyStringAsUndefined: true,
});
