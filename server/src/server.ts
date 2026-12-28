import http from 'node:http';
import { app } from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { initSocketServer } from './sockets/socketServer.js';
import { startMonitorScheduler, stopMonitorScheduler } from './monitor/scheduler.js';
import { seedDatabase } from './utils/seed.js';

async function bootstrap(): Promise<void> {
  await connectDB();
  await seedDatabase();

  const server = http.createServer(app);
  initSocketServer(server);
  startMonitorScheduler();

  server.listen(env.PORT, () => {
    console.log(`[STARKOPS Server] Listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal: string) => {
    console.log(`\n[STARKOPS Server] ${signal} received, shutting down cleanly...`);
    stopMonitorScheduler();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[STARKOPS Server] Fatal startup error:', err);
  process.exit(1);
});
