import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function normalizeBackendUrl(rawUrl: string): string {
  if (!rawUrl || rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
    return rawUrl.replace(/\/+$/, '');
  }
  const host = rawUrl.includes('.onrender.com')
    ? `https://${rawUrl}`
    : `https://${rawUrl}.onrender.com`;
  return host.replace(/\/+$/, '');
}

function resolveBackendUrl(): string {
  const raw =
    process.env.API_URL ||
    process.env.BACKEND_URL ||
    (process.env.NODE_ENV === 'production'
      ? 'https://ares-backend-8xa1.onrender.com'
      : 'http://127.0.0.1:8000');
  return normalizeBackendUrl(raw);
}

/**
 * Bridges /api/v1/health to FastAPI's root /health endpoint without modifying
 * next.config.mjs rewrites or the backend route table.
 */
export async function GET() {
  const backendUrl = resolveBackendUrl();
  try {
    const upstream = await fetch(`${backendUrl}/health`, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    const text = await upstream.text();
    try {
      const json = JSON.parse(text);
      return NextResponse.json(json, { status: upstream.status });
    } catch {
      return NextResponse.json(
        { status: 'error', detail: 'Invalid upstream health payload' },
        { status: 502 },
      );
    }
  } catch (err) {
    return NextResponse.json(
      {
        status: 'error',
        detail: err instanceof Error ? err.message : 'Unable to reach backend /health',
      },
      { status: 503 },
    );
  }
}
