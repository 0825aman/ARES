import { apiFetch, ApiError } from './client';
import type { HealthStatusResponse, SystemHealthCheck } from '@/lib/types/health';

let inflightHealthCheck: Promise<SystemHealthCheck> | null = null;

/**
 * Probes GET /api/v1/health via the shared apiFetch helper and records measured
 * round-trip latency in milliseconds without mutating or inventing fields.
 */
export function getSystemHealth(): Promise<SystemHealthCheck> {
  if (inflightHealthCheck) {
    return inflightHealthCheck;
  }

  inflightHealthCheck = (async () => {
    const startedAt =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const health = await apiFetch<HealthStatusResponse>('/api/v1/health');
      const endedAt =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
      const rttMs = Math.max(1, Math.round(endedAt - startedAt));
      return {
        ok: health.status === 'ok' && health.database === 'ok',
        status: health.database === 'ok' ? health.status : 'degraded',
        version: health.version,
        environment: health.environment,
        database: health.database,
        rttMs,
        checkedAt: Date.now(),
      };
    } catch (err) {
      const endedAt =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
      const rttMs = Math.max(1, Math.round(endedAt - startedAt));
      if (err instanceof ApiError && err.status === 503) {
        return {
          ok: false,
          status: 'degraded',
          database: 'error',
          rttMs,
          checkedAt: Date.now(),
          error: err.message,
        };
      }
      return {
        ok: false,
        status: 'unreachable',
        rttMs,
        checkedAt: Date.now(),
        error:
          err instanceof Error ? err.message : 'Unable to reach health endpoint',
      };
    } finally {
      inflightHealthCheck = null;
    }
  })();

  return inflightHealthCheck;
}
