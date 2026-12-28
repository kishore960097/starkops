import { z } from 'zod';

const loginIdentifierSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Email is required')
  .regex(/^[^\s@]+@[^\s@]+$/, 'Please enter a valid login ID (e.g. admin@starkops)');

export const loginSchema = z.object({
  body: z.object({
    email: loginIdentifierSchema,
    password: z.string().min(1, 'Password is required'),
  }),
});

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    title: z.string().trim().min(2).max(80).optional(),
  }),
});
