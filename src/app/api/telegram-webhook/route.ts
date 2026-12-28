import { waitUntil } from "@vercel/functions";
import { NextResponse, type NextRequest } from "next/server";

import { DEFAULT_INVOICE_TIME_ZONE } from "@/app/api/generate-invoice/invoice-time-zone";
import { runProductionGenerateMonthlyInvoice } from "@/app/api/generate-invoice/run-production-generate-invoice";
import {
  isValidWebhookSecret,
  TELEGRAM_SECRET_HEADER,
} from "@/app/api/telegram-webhook/lib/is-valid-webhook-secret";
import {
  clearQueuedJob,
  queueInvoiceGeneration,
} from "@/app/api/telegram-webhook/lib/telegram-queue";
import {
  telegramSenderSchema,
  telegramUpdateSchema,
} from "@/app/api/telegram-webhook/schema/telegram-schema";
import { env } from "@/env";
import { sendTelegramMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";

// serverless function can run for max 30 seconds
export const maxDuration = 30; // Set to 30 seconds

/**
 * Handles incoming Telegram webhook updates.
 * Processes /generate commands from the owner to trigger invoice generation.
 *
 * The sender in the body is only trustworthy because the secret header proves the
 * request comes from Telegram, so that check runs first, before the body is read.
 * Requests that fail it, and messages from anyone but the owner, are only logged:
 * a Telegram message per rejected request would let strangers flood the owner's chat.
 * @param req - Next.js request object containing Telegram update payload
 * @returns JSON response indicating webhook was processed
 */
export async function POST(req: NextRequest) {
  const isFromTelegram = isValidWebhookSecret({
    receivedSecret: req.headers.get(TELEGRAM_SECRET_HEADER),
    expectedSecret: env.TELEGRAM_WEBHOOK_SECRET,
  });

  if (!isFromTelegram) {
    console.error("[telegram-webhook] Missing or invalid secret token");
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const body: unknown = JSON.parse(await req.text());

    // Checked before the full validation, so that nothing a stranger sends to the
    // bot reaches the owner's chat. In a private chat, the chat id is the user id.
    const ownerId = Number(env.TELEGRAM_CHAT_ID);
    const sender = telegramSenderSchema.safeParse(body);
    const isFromOwner =
      sender.success &&
      sender.data.message.from.id === ownerId &&
      sender.data.message.chat.id === ownerId;

    if (!isFromOwner) {
      console.error("[telegram-webhook] Ignored an update not from the owner");

      // 200, so Telegram does not keep retrying the update
      return new NextResponse(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Parse and validate incoming Telegram update
    const parseResult = telegramUpdateSchema.safeParse(body);

    if (!parseResult.success) {
      console.error(
        "[telegram-webhook] Invalid webhook payload:",
        parseResult.error.issues,
      );

      await sendTelegramMessage({
        message: "❌ Invalid webhook payload.",
      });

      return new NextResponse(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    const chatId = parseResult.data.message.chat.id;

    // Check if already processing - prevents duplicate invoices from Telegram retries
    const queued = await queueInvoiceGeneration(chatId);
    if (!queued) {
      console.error(
        `[telegram-webhook] Job already queued for chat ${chatId}, ignoring retry`,
      );

      await sendTelegramMessage({
        message: "⏳ Job already queued for this chat, ignoring retry",
      });

      return new NextResponse(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Fire-and-forget invoice generation: don't await the background work
    // https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package#waituntil
    waitUntil(handleInvoiceGenerate({ chatId }));

    return new NextResponse(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[telegram-webhook] Error in webhook:", error);

    try {
      await sendTelegramMessage({
        message: `🚨 Webhook error: ${error instanceof Error ? error.message : "Unknown error"}`,
      });
    } catch (telegramError) {
      console.error(
        "[telegram-webhook] Failed to send error message:",
        telegramError,
      );
    }

    return new NextResponse(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }
}

/**
 * Handles the invoice generation request triggered via Telegram.
 * Sends status updates to the user and manages the generation queue.
 *
 * @param chatId - The Telegram chat ID to send status messages to
 */
async function handleInvoiceGenerate({ chatId }: { chatId: number }) {
  try {
    await sendTelegramMessage({
      message: "⏳ Generating invoices... Please wait.",
    });

    // IMPORTANT: for local development, we *DON'T* want to send emails and upload to Google Drive
    const isProduction = process.env.VERCEL_ENV === "production";

    const result = await runProductionGenerateMonthlyInvoice({
      shouldSendEmail: isProduction,
      shouldUploadToGoogleDrive: isProduction,
      timeZone: DEFAULT_INVOICE_TIME_ZONE,
    });

    console.info("[telegram-webhook] Report:", result.report);

    if (!result.ok) {
      console.error(
        `[telegram-webhook] Failed to generate invoice (${result.kind}):`,
        result.error,
      );

      // Only send failure notification if notification itself did not fail.
      // If result.kind is "notification_failed", previous notification (email or Telegram) already failed,
      // so suppress further Telegram failure message to avoid recursion or spam.
      if (result.kind !== "notification_failed") {
        await sendTelegramMessage({
          message: `❌ Failed to generate invoices.\n\n${result.error}`,
        });
      }
    }
  } catch (error) {
    console.error("[telegram-webhook] handleInvoiceGenerate error:", error);
    try {
      await sendTelegramMessage({
        message: `🚨 Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      });
    } catch (error) {
      console.error("[telegram-webhook] Failed to send error message:", error);
    }
  } finally {
    await clearQueuedJob(chatId);
  }
}
