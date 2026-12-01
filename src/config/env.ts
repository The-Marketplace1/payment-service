import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(8000),
  LOG_LEVEL: z.string().default("info"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  SERVICE_API_KEY: z.string().min(32, "SERVICE_API_KEY must be at least 32 characters"),
  SESSION_SECRET: z.string().optional(),
  PAYSTACK_SECRET_KEY: z.string().optional(),
  PAYSTACK_PUBLIC_KEY: z.string().optional(),
  FLUTTERWAVE_SECRET_KEY: z.string().optional(),
  FLUTTERWAVE_PUBLIC_KEY: z.string().optional(),
  FLUTTERWAVE_ENCRYPTION_KEY: z.string().optional(),
  COMMISSION_RATE: z.coerce.number().min(0).max(1).default(0.05),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const messages = Object.entries(parsed.error.flatten().fieldErrors)
    .map(([field, errors]) => `  ${field}: ${errors?.join(", ")}`)
    .join("\n");
  throw new Error(`Invalid payment service environment variables:\n${messages}`);
}
export const env = parsed.data;
export type Env = typeof env;
