import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3003),
  DATABASE_URL: z.string().min(1),
  COMMERCE_GRPC_URL: z.string().default('localhost:50053'),
  GATEWAY_INTERNAL_URL: z.string().default('http://localhost:3000'),
  SERVICE_NAME: z.string().default('commerce-service'),
  SERVICE_VERSION: z.string().default('0.0.1'),
  NATS_URL: z.string().min(1).default('nats://localhost:4222'),
  NATS_PLATFORM_EVENTS_SUBJECT: z
    .string()
    .min(1)
    .default('axulith.platform.events'),
});

export type Env = z.infer<typeof envSchema>;
