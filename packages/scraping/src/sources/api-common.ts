export const num = (x: unknown): number | null => {
  if (x === null || x === undefined || x === '') return null;
  const n = typeof x === 'number' ? x : Number(String(x).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
};
export const str = (x: unknown): string | null => (typeof x === 'string' && x.trim() ? x.trim() : null);
export const obj = (x: unknown): Record<string, unknown> =>
  x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {};

export async function getJson(url: string, headers: Record<string, string>, name: string): Promise<Record<string, unknown>> {
  const res = await fetch(url, { headers: { Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(20000) });
  if (res.status === 401 || res.status === 403) throw new Error(`${name} rejected the API key (${res.status})`);
  if (res.status === 429) throw new Error(`${name} request limit reached`);
  if (!res.ok) throw new Error(`${name} returned ${res.status}`);
  return obj(await res.json());
}
