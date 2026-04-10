import { BadRequestException } from "@nestjs/common";
import { z } from "zod";

const consumerContextSchema = z.object({
  tenantId: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9][a-z0-9._-]*$/i),
  frontendAppCategory: z.string().trim().min(1).max(64),
  frontendId: z.string().trim().min(1).max(64),
  audience: z.enum(["customer", "operator", "partner"]),
});

export interface ConsumerContext {
  tenantId: string;
  frontendAppCategory: string;
  frontendId: string;
  audience: "customer" | "operator" | "partner";
}

export function parseConsumerContext(
  consumerContext?: ConsumerContext,
): ConsumerContext {
  const parsed = consumerContextSchema.safeParse(consumerContext);
  if (parsed.success) {
    return parsed.data;
  }

  throw new BadRequestException(
    "A valid consumer context is required for commerce-service requests.",
  );
}
