import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const s = (max: number) => z.string().trim().max(max);

const fields = {
  phone: s(50),
  portfolio: s(500),
  stage: s(200),
  income: s(100),
  bottleneck: s(5000),
  hours: s(50),
  decision: s(200),
  invest: s(200),
  timeline: s(200),
};

const applicationSchema = z.object({
  ...fields,
  name: s(200).min(1),
  email: z.string().trim().email().max(320),
  status: z.literal("complete").default("complete"),
});

// Partial capture: sent when the money gate is answered, before full submit.
const partialSchema = z.object({
  ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.optional()])),
  name: s(200).optional(),
  email: s(320).optional(),
  status: z.literal("partial"),
});

const inputSchema = z.union([applicationSchema, partialSchema]);

export const submitApplication = createServerFn({ method: "POST" })
  .inputValidator((d) => inputSchema.parse(d))
  .handler(async ({ data }) => {
    const url = process.env["APPLICATION_WEBHOOK_URL"];
    if (!url) {
      console.error("APPLICATION_WEBHOOK_URL is not set");
      return { ok: false as const };
    }
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, submitted_at: new Date().toISOString(), source: "Droppable Studio application" }),
    });
    if (!res.ok) {
      console.error(`Webhook failed [${res.status}]: ${await res.text()}`);
      return { ok: false as const };
    }
    return { ok: true as const };
  });
