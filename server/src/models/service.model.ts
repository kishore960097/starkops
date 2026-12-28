import mongoose, { Schema, type Document } from 'mongoose';

export type ServiceStatus = 'healthy' | 'degraded' | 'down' | 'paused';

export interface IService extends Document {
  name: string;
  slug: string;
  url: string;
  method: 'GET' | 'HEAD';
  status: ServiceStatus;
  isPaused: boolean;
  intervalSeconds: number;
  timeoutMs: number;
  latencyThresholdMs: number;
  lastStatusCode: number | null;
  lastLatencyMs: number | null;
  lastError: string | null;
  lastCheckedAt: Date | null;
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  uptime24h: number;
  dependencies: mongoose.Types.ObjectId[];
  group: string;
  createdBy: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const serviceSchema = new Schema<IService>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    url: { type: String, required: true, trim: true },
    method: { type: String, enum: ['GET', 'HEAD'], default: 'GET' },
    status: {
      type: String,
      enum: ['healthy', 'degraded', 'down', 'paused'],
      default: 'healthy',
    },
    isPaused: { type: Boolean, default: false },
    intervalSeconds: { type: Number, default: 30, min: 10, max: 3600 },
    timeoutMs: { type: Number, default: 10000, min: 1000, max: 30000 },
    latencyThresholdMs: { type: Number, default: 800, min: 100, max: 30000 },
    lastStatusCode: { type: Number, default: null },
    lastLatencyMs: { type: Number, default: null },
    lastError: { type: String, default: null },
    lastCheckedAt: { type: Date, default: null },
    consecutiveFailures: { type: Number, default: 0 },
    consecutiveSuccesses: { type: Number, default: 0 },
    uptime24h: { type: Number, default: 100 },
    dependencies: [{ type: Schema.Types.ObjectId, ref: 'Service' }],
    group: { type: String, default: 'Core Platform', trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const Service = mongoose.model<IService>('Service', serviceSchema);
