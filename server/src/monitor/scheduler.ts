import { Service } from '../models/service.model.js';
import { checkUrlHealth } from './healthChecker.js';
import { processCheckOutcome } from './incidentEngine.js';
import { emitEvent } from '../sockets/socketServer.js';
import { SOCKET_EVENTS } from '../sockets/events.js';

let loopTimer: NodeJS.Timeout | null = null;
let isMasterPaused = false;
let isRunningCycle = false;

export function getMonitorState() {
  return {
    masterPaused: isMasterPaused,
    active: loopTimer !== null,
  };
}

export function setMasterPaused(paused: boolean) {
  isMasterPaused = paused;
  emitEvent(SOCKET_EVENTS.MONITOR_STATE, getMonitorState());
  return getMonitorState();
}

export async function runDueHealthChecks(forceAll = false): Promise<void> {
  if (isMasterPaused || isRunningCycle) return;
  isRunningCycle = true;

  try {
    const services = await Service.find({ isPaused: false });
    const now = Date.now();

    for (const service of services) {
      const lastChecked = service.lastCheckedAt ? service.lastCheckedAt.getTime() : 0;
      const dueMs = service.intervalSeconds * 1000;

      if (!forceAll && now - lastChecked < dueMs) {
        continue;
      }

      try {
        const outcome = await checkUrlHealth(service.url, service.method, service.timeoutMs);
        await processCheckOutcome(service, outcome);
      } catch (err) {
        await processCheckOutcome(service, {
          isUp: false,
          statusCode: null,
          latencyMs: 0,
          errorMessage: err instanceof Error ? err.message : 'Health probe blocked or failed',
          checkedAt: new Date(),
        });
      }
    }
  } finally {
    isRunningCycle = false;
  }
}

export async function checkSingleServiceNow(serviceId: string) {
  const service = await Service.findById(serviceId);
  if (!service) return null;

  try {
    const outcome = await checkUrlHealth(service.url, service.method, service.timeoutMs);
    await processCheckOutcome(service, outcome);
    return await Service.findById(serviceId);
  } catch (err) {
    await processCheckOutcome(service, {
      isUp: false,
      statusCode: null,
      latencyMs: 0,
      errorMessage: err instanceof Error ? err.message : 'Health probe failed',
      checkedAt: new Date(),
    });
    return await Service.findById(serviceId);
  }
}

export function startMonitorScheduler(): void {
  if (loopTimer) return;
  loopTimer = setInterval(() => {
    void runDueHealthChecks(false);
  }, 5000);
}

export function stopMonitorScheduler(): void {
  if (loopTimer) {
    clearInterval(loopTimer);
    loopTimer = null;
  }
}
