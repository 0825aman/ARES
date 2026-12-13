export interface HealthStatusResponse {
  status: 'ok';
  version: string;
  environment: string;
  database: 'ok' | 'error';
}

export interface SystemHealthCheck {
  ok: boolean;
  status: 'ok' | 'degraded' | 'unreachable';
  version?: string;
  environment?: string;
  database?: 'ok' | 'error';
  rttMs: number;
  checkedAt: number;
  error?: string;
}
