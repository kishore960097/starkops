import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { corsOptions } from './config/cors.js';
import { apiRateLimiter } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';
import routes from './routes/index.js';
import { AppError } from './utils/appError.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/health', (_req, res) => {
    res.status(200).json({
      success: true,
      data: { service: 'starkops-api', status: 'ok', timestamp: new Date().toISOString() },
    });
  });

  app.use('/api', apiRateLimiter, routes);

  app.use((_req, _res, next) => {
    next(new AppError('API route not found', 404, 'ROUTE_NOT_FOUND'));
  });

  app.use(errorHandler);
  return app;
}

export const app = createApp();
