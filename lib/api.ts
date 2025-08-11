export type HealthResponse = {
  status?: string;
  db?: unknown;
};

const getBaseUrl = () => {
  const fromEnv = (globalThis as any).process?.env?.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (fromEnv && fromEnv.length > 0) return fromEnv.replace(/\/+$/, '');
  // Fallback assumes backend mounted at /api/v1 when served behind same host
  return '/api/v1';
};

export async function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const base = getBaseUrl();
  const url = `${base}/health`;
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Health check failed: ${res.status} ${res.statusText}`);
  }
  return res.json();
}
