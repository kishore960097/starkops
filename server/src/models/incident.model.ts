import mongoose, { Schema, type Document } from 'mongoose';

export type IncidentSeverity = 'critical' | 'warning' | 'info';
export type IncidentStatus = 'open' | 'working' | 'investigating' | 'identified' | 'resolved';

export interface IIncidentTimelineEvent {
  stage: string;
  label: string;
  detail: string;
  actor: string;
  timestamp: Date;
}

export interface IIncident extends Document {
  code: string;
  serviceId: mongoose.Types.ObjectId | null;
  serviceName: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  assigneeId: mongoose.Types.ObjectId | null;
  assigneeName: string;
  correlatedServiceIds: mongoose.Types.ObjectId[];
  rootCause: {
    problem: string;
    cause: string;
    fix: string;
    prevention: string;
  };
  timeline: IIncidentTimelineEvent[];
  startedAt: Date;
  resolvedAt: Date | null;
  downtimeSeconds: number;
  autoResolved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const timelineEventSchema = new Schema<IIncidentTimelineEvent>(
  {
    stage: { type: String, required: true },
    label: { type: String, required: true },
    detail: { type: String, required: true },
    actor: { type: String, default: 'System' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const incidentSchema = new Schema<IIncident>(
  {
    code: { type: String, required: true, unique: true, index: true },
    serviceId: { type: Schema.Types.ObjectId, ref: 'Service', default: null, index: true },
    serviceName: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    severity: { type: String, enum: ['critical', 'warning', 'info'], default: 'critical' },
    status: {
      type: String,
      enum: ['open', 'working', 'investigating', 'identified', 'resolved'],
      default: 'open',
      index: true,
    },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    assigneeName: { type: String, default: 'Unassigned' },
    correlatedServiceIds: [{ type: Schema.Types.ObjectId, ref: 'Service' }],
    rootCause: {
      problem: { type: String, default: '' },
      cause: { type: String, default: '' },
      fix: { type: String, default: '' },
      prevention: { type: String, default: '' },
    },
    timeline: [timelineEventSchema],
    startedAt: { type: Date, default: Date.now },
    resolvedAt: { type: Date, default: null },
    downtimeSeconds: { type: Number, default: 0 },
    autoResolved: { type: Boolean, default: false },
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

export const Incident = mongoose.model<IIncident>('Incident', incidentSchema);
