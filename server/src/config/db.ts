import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer: { stop: () => Promise<unknown> } | null = null;

export async function connectDB(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;

  try {
    await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 1000,
    });
    console.log(`[DB] Connected to MongoDB`);
  } catch (err) {
    if (env.NODE_ENV === 'development') {
      console.warn('[DB] Local MongoDB unavailable, starting in-memory MongoDB for development...');
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      memoryServer = mongod;
      await mongoose.connect(mongod.getUri());
      console.log('[DB] Connected to in-memory MongoDB (development fallback)');
      return;
    }
    throw err;
  }
}

export async function disconnectDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
