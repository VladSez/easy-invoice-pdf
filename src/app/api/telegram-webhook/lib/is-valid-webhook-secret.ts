import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Header Telegram adds to every webhook request when the webhook was registered
 * with a `secret_token`, see https://core.telegram.org/bots/api#setwebhook
 */
export const TELEGRAM_SECRET_HEADER = "x-telegram-bot-api-secret-token";

interface IsValidWebhookSecretArgs {
  /** Value of the secret header, `null` when the request has none. */
  receivedSecret: string | null;
  /** The secret the webhook was registered with. */
  expectedSecret: string;
}

/**
 * Whether a webhook request really comes from Telegram.
 *
 * Both values are hashed first because `timingSafeEqual` needs inputs of equal
 * length. Fails closed: an empty expected secret never matches.
 */
export function isValidWebhookSecret({
  receivedSecret,
  expectedSecret,
}: IsValidWebhookSecretArgs): boolean {
  if (!receivedSecret || !expectedSecret) {
    return false;
  }

  return timingSafeEqual(sha256(receivedSecret), sha256(expectedSecret));
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest();
}
