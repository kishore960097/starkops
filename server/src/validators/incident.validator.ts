import { z } from 'zod';

export const createIncidentSchema = z.object({
  body: z.object({
    serviceId: z.string().min(1).optional(),
    serviceName: z.string().trim().min(2).max(100).optional(),
    title: z.string().trim().min(3, 'Title is required').max(160),
    description: z.string().trim().max(1000).default(''),
    severity: z.enum(['critical', 'warning', 'info']).default('critical'),
  }),
});

export const updateIncidentSchema = z.object({
  body: z.object({
    status: z.enum(['open', 'working', 'investigating', 'identified', 'resolved']).optional(),
    severity: z.enum(['critical', 'warning', 'info']).optional(),
    assigneeId: z.string().nullable().optional(),
    assigneeName: z.string().trim().max(80).optional(),
    rootCause: z
      .object({
        problem: z.string().max(1000).optional(),
        cause: z.string().max(1000).optional(),
        fix: z.string().max(1000).optional(),
        prevention: z.string().max(1000).optional(),
      })
      .optional(),
  }),
});
