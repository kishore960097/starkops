import type { Request, Response, NextFunction } from 'express';
import type { ZodTypeAny } from 'zod';
import { AppError } from '../utils/appError.js';

export function validate(schema: ZodTypeAny) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!result.success) {
      const flattened = result.error.flatten();
      return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', flattened));
    }

    if (result.data.body) {
      req.body = result.data.body;
    }
    next();
  };
}
