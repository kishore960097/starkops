import mongoose, { Schema, type Document } from 'mongoose';

export interface IActivityLog extends Document {
  actorId: mongoose.Types.ObjectId | null;
  actorName: string;
  action: string;
  target: string;
  targetType: 'service' | 'incident' | 'alert' | 'user' | 'system';
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const activityLogSchema = new Schema<IActivityLog>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    actorName: { type: String, required: true },
    action: { type: String, required: true },
    target: { type: String, required: true },
    targetType: {
      type: String,
      enum: ['service', 'incident', 'alert', 'user', 'system'],
      default: 'system',
    },
    metadata: { type: Schema.Types.Mixed, default: {} },
    createdAt: { type: Date, default: Date.now, index: true },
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

export const ActivityLog = mongoose.model<IActivityLog>('ActivityLog', activityLogSchema);
