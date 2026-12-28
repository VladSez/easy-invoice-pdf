import * as z from "zod";

const telegramMessageSchema = z
  .object({
    message_id: z.number().int(),
    from: z.object({
      id: z.number().int(),
      is_bot: z.boolean(),
      first_name: z.string(),
    }),
    chat: z.object({
      id: z.number().int(),
      type: z.string(),
    }),
    date: z.number().int().nonnegative(),
    text: z
      .string()
      .min(1, "Text cannot be empty")
      .refine(
        (val) => {
          return val === "/generate";
        },
        {
          message: "Only '/generate' command is supported",
        },
      ),
    entities: z
      .array(
        z.object({
          offset: z.number().int().nonnegative(),
          length: z.number().int().positive(),
          type: z.string(),
        }),
      )
      .optional(),
  })
  .strict();

/** Only who sent an update and in which chat, whatever else it holds. */
export const telegramSenderSchema = z.object({
  message: z.object({
    from: z.object({ id: z.number().int() }),
    chat: z.object({ id: z.number().int() }),
  }),
});

export const telegramUpdateSchema = z
  .object({
    update_id: z.number().int(),
    message: telegramMessageSchema,
  })
  .strict();
