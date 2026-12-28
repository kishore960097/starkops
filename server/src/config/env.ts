import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  MONGO_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/starkops'),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .default('starkops_dev_super_secret_key_2026'),
  CLIENT_URL: z.string().min(1).default('http://localhost:5173'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  ALLOW_LOCAL_IN_DEV: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
  ADMIN_NAME: z.string().trim().min(1).default('Kishore'),
  ADMIN_EMAIL: z.string().trim().toLowerCase().min(1).default('admin@starkops'),
  ADMIN_PASSWORD: z
    .string()
    .min(1)
    .default(process.env.NODE_ENV === 'test' ? 'starkops123' : 'starkops123'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
