import { assertSafeTargetUrl } from './ssrfGuard.js';

export interface HealthCheckOutcome {
  isUp: boolean;
  statusCode: number | null;
  latencyMs: number;
  errorMessage: string | null;
  checkedAt: Date;
}

export async function checkUrlHealth(
  url: string,
  method: 'GET' | 'HEAD' = 'GET',
  timeoutMs = 10000
): Promise<HealthCheckOutcome> {
  const checkedAt = new Date();
  await assertSafeTargetUrl(url);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = performance.now();

  try {
    const response = await fetch(url, {
      method,
      redirect: 'manual',
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        'User-Agent': 'STARKOPS-Monitor/1.0',
        Accept: 'application/json, text/plain, */*',
      },
    });

    const latencyMs = Math.max(1, Math.round(performance.now() - start));
    const statusCode = response.status;

    // 3xx redirects are blocked from following in manual mode to prevent SSRF redirect bounces
    if (statusCode >= 300 && statusCode < 400) {
      return {
        isUp: false,
        statusCode,
        latencyMs,
        errorMessage: `HTTP ${statusCode} redirect blocked (manual redirect policy)`,
        checkedAt,
      };
    }

    if (statusCode >= 200 && statusCode < 300) {
      return {
        isUp: true,
        statusCode,
        latencyMs,
        errorMessage: null,
        checkedAt,
      };
    }

    return {
      isUp: false,
      statusCode,
      latencyMs,
      errorMessage: `HTTP ${statusCode} ${response.statusText || 'Error'}`.trim(),
      checkedAt,
    };
  } catch (err) {
    const latencyMs = Math.max(1, Math.round(performance.now() - start));
    const error = err as { name?: string; message?: string };
    const isAbort = error.name === 'AbortError';
    return {
      isUp: false,
      statusCode: null,
      latencyMs,
      errorMessage: isAbort ? `Request timeout after ${timeoutMs} ms` : error.message || 'Network failure',
      checkedAt,
    };
  } finally {
    clearTimeout(timer);
  }
}
