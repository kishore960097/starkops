import { z } from 'zod';

export const createServiceSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(100),
    url: z.string().trim().url('Valid HTTP/HTTPS URL is required'),
    method: z.enum(['GET', 'HEAD']).default('GET'),
    intervalSeconds: z.coerce.number().int().min(10).max(3600).default(30),
    timeoutMs: z.coerce.number().int().min(1000).max(30000).default(10000),
    latencyThresholdMs: z.coerce.number().int().min(100).max(30000).default(800),
    dependencies: z.array(z.string()).default([]),
    group: z.string().trim().max(60).default('Core Platform'),
  }),
});

export const updateServiceSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    url: z.string().trim().url().optional(),
    method: z.enum(['GET', 'HEAD']).optional(),
    intervalSeconds: z.coerce.number().int().min(10).max(3600).optional(),
    timeoutMs: z.coerce.number().int().min(1000).max(30000).optional(),
    latencyThresholdMs: z.coerce.number().int().min(100).max(30000).optional(),
    dependencies: z.array(z.string()).optional(),
    group: z.string().trim().max(60).optional(),
    isPaused: z.boolean().optional(),
  }),
});

export const testUrlSchema = z.object({
  body: z.object({
    url: z.string().trim().url('Valid HTTP/HTTPS URL is required'),
    method: z.enum(['GET', 'HEAD']).default('GET'),
    timeoutMs: z.coerce.number().int().min(1000).max(30000).default(10000),
  }),
});
