import mongoose, { Schema, type Document } from 'mongoose';

export interface IHealthCheck extends Document {
  serviceId: mongoose.Types.ObjectId;
  isUp: boolean;
  status: 'healthy' | 'degraded' | 'down';
  statusCode: number | null;
  latencyMs: number;
  errorMessage: string | null;
  checkedAt: Date;
}

const healthCheckSchema = new Schema<IHealthCheck>(
  {
    serviceId: { type: Schema.Types.ObjectId, ref: 'Service', required: true, index: true },
    isUp: { type: Boolean, required: true },
    status: { type: String, enum: ['healthy', 'degraded', 'down'], required: true },
    statusCode: { type: Number, default: null },
    latencyMs: { type: Number, required: true },
    errorMessage: { type: String, default: null },
    checkedAt: { type: Date, default: Date.now, index: true },
  },
  {
    timestamps: false,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

healthCheckSchema.index({ serviceId: 1, checkedAt: -1 });

export const HealthCheck = mongoose.model<IHealthCheck>('HealthCheck', healthCheckSchema);
