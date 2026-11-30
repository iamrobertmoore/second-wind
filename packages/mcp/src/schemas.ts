import { z } from "zod";

/**
 * Each tool has two schemas built from one definition.
 * - `typed` checks the input and carries the owner-language messages.
 * - `advert` is what the SDK sees. It accepts anything but publishes the same
 *   field types and descriptions to Kiro. This keeps the SDK from replacing our
 *   messages with its own wording and schema paths.
 */
export type ToolInput<S extends z.ZodRawShape> = {
  advert: z.ZodObject<Record<string, z.ZodOptional<z.ZodAny>>>;
  parse(args: unknown): { ok: true; value: z.infer<z.ZodObject<S>> } | { ok: false; message: string };
};

export function defineInput<S extends z.ZodRawShape>(shape: S): ToolInput<S> {
  const typed = z.object(shape);
  const json = z.toJSONSchema(typed, { unrepresentable: "any", io: "input" }) as {
    properties: Record<string, Record<string, unknown>>;
    required?: string[];
  };
  const fields = Object.fromEntries(
    Object.entries(json.properties).map(([name, schema]) => [name, z.any().meta(schema).optional()]),
  );
  const advert = z.object(fields).meta({ required: json.required ?? [] });
  return {
    advert,
    parse(args) {
      const result = typed.safeParse(args ?? {});
      if (result.success) return { ok: true, value: result.data };
      const messages = [...new Set(result.error.issues.map((issue) => issue.message))];
      return { ok: false, message: messages.join(" ") };
    },
  };
}

/** A required line of text, with an owner-language message for each way it can go wrong. */
function text(ask: string, example: string, describe: string) {
  const message = `${ask}, for example ${example}.`;
  return z
    .string({ error: message })
    .refine((value) => value.trim().length > 0, { error: message })
    .describe(describe);
}

export const makeField = text("Say which make the device is", "Pioneer", "Make of the device, for example Pioneer.");
export const modelField = text("Say which model the device is", "PL-225", "Model of the device, for example PL-225.");
export const typeCodeField = text(
  "Give the type letters printed on the rating plate",
  "WB",
  "Type code printed on the rating plate, for example WB. If the plate prints none, use lookup_variant to see the types for the model.",
);
export const topicField = text(
  "Say what you want the manual page for",
  "variant table, parts list or belt fitting",
  "Topic to cite: variant table, parts list, supply source, or a part such as belt.",
);

const number = (what: string) =>
  z.number({ error: `The ${what} must be a number.` }).refine(Number.isFinite, { error: `The ${what} must be a number.` });

const listOf = (what: string) => z.array(z.string({ error: `Each ${what} must be text.` }), { error: `The ${what}s must be a list of text.` });

const rangeSchema = z
  .object(
    {
      min: number("lowest rated voltage"),
      max: number("highest rated voltage"),
    },
    { error: "Give the rated voltage as a lowest and a highest voltage, for example 220 and 240." },
  )
  .refine((range) => range.min <= range.max, {
    error: "The rated voltage range is the wrong way round: the lowest voltage must not be above the highest.",
  });

/** What the listing says. Every claim is the seller's statement. All are optional. */
export const candidateSchema = z
  .object(
    {
      part: z
        .string({ error: "Say which part the listing is meant to replace, for example belt or PEB1060." })
        .optional()
        .describe("The part this listing is meant to replace: a part number or a description from list_parts, for example belt."),
      models: listOf("model").optional().describe("Device models the listing says it suits."),
      part_numbers: listOf("part number").optional().describe("Part numbers the listing claims."),
      rated_volts: rangeSchema.optional().describe("Voltage range the listing rates the part for."),
      connector: z
        .object(
          {
            type: z.string({ error: "Say the connector type the listing gives." }),
            pins: z
              .number({ error: "The pin count must be a whole number." })
              .int({ error: "The pin count must be a whole number." })
              .positive({ error: "The pin count must be a whole number." })
              .optional(),
          },
          { error: "Give the connector as a type and, if known, a pin count." },
        )
        .optional()
        .describe("Connector the listing gives."),
      dimensions: z
        .array(
          z.object(
            {
              name: z.string({ error: "Say what each measurement is, for example length." }),
              value: number("measurement"),
            },
            { error: "Give each measurement as a name and a number, for example length 195." },
          ),
          { error: "The measurements must be a list, for example length 195." },
        )
        .optional()
        .describe("Measurements the listing gives, for example length 195."),
    },
    { error: "Describe the listing with what it claims: models, part numbers, voltage, connector or measurements." },
  )
  .describe("What the listing claims. These are the seller's statements, not measurements.");

export type CandidateInput = z.infer<typeof candidateSchema>;
