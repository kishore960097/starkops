import mongoose, { Schema, type Document } from 'mongoose';

export type AlertSeverity = 'critical' | 'warning' | 'recovered';

export interface IAlert extends Document {
  serviceId: mongoose.Types.ObjectId | null;
  serviceName: string;
  incidentId: mongoose.Types.ObjectId | null;
  incidentCode: string | null;
  severity: AlertSeverity;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
}

const alertSchema = new Schema<IAlert>(
  {
    serviceId: { type: Schema.Types.ObjectId, ref: 'Service', default: null },
    serviceName: { type: String, required: true },
    incidentId: { type: Schema.Types.ObjectId, ref: 'Incident', default: null },
    incidentCode: { type: String, default: null },
    severity: { type: String, enum: ['critical', 'warning', 'recovered'], required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false, index: true },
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

export const Alert = mongoose.model<IAlert>('Alert', alertSchema);
