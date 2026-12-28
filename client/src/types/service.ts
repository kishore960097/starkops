export type ServiceStatus = 'healthy' | 'degraded' | 'down' | 'paused';

export interface ServiceDependencyRef {
  _id: string;
  name: string;
  slug: string;
  status: ServiceStatus;
  lastLatencyMs: number | null;
  url?: string;
}

export interface MonitoredService {
  _id: string;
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
  lastCheckedAt: string | null;
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  uptime24h: number;
  dependencies: ServiceDependencyRef[] | string[];
  group: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface HealthCheckRecord {
  _id: string;
  serviceId: string;
  isUp: boolean;
  status: 'healthy' | 'degraded' | 'down';
  statusCode: number | null;
  latencyMs: number;
  errorMessage: string | null;
  checkedAt: string;
}

export interface TestUrlResult {
  isUp: boolean;
  statusCode: number | null;
  latencyMs: number;
  errorMessage: string | null;
  checkedAt: string;
}
