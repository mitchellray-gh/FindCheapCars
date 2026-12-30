export async function fetchListings(params: Record<string, string | number | undefined>) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== '' && val !== null) {
      searchParams.set(key, String(val));
    }
  });
  const res = await fetch(`/api/listings?${searchParams}`);
  if (!res.ok) throw new Error('Failed to fetch listings');
  return res.json();
}

export async function fetchListing(id: number) {
  const res = await fetch(`/api/listings/${id}`);
  if (!res.ok) throw new Error('Failed to fetch listing');
  return res.json();
}

export async function fetchMakes() {
  const res = await fetch('/api/makes');
  if (!res.ok) throw new Error('Failed to fetch makes');
  return res.json();
}

export async function fetchModels(make: string) {
  const res = await fetch(`/api/models?make=${encodeURIComponent(make)}`);
  if (!res.ok) throw new Error('Failed to fetch models');
  return res.json();
}

export async function triggerScrape(params: {
  source: string;
  zipCode: string;
  maxPages?: number;
  maxPrice?: number;
}) {
  const res = await fetch('/api/scrape', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  // When every site failed, the reply still says why for each one.
  if (!res.ok && !data?.perSource) throw new Error(data?.error || 'Scrape failed');
  return data;
}

export async function fetchSources(): Promise<Array<{ name: string; label: string; ready: boolean; reason: string | null }>> {
  const res = await fetch('/api/sources');
  if (!res.ok) throw new Error('Failed to fetch sources');
  return res.json();
}

export async function fetchComplaints(v: { make: string; model: string; year: number }) {
  const res = await fetch(`/api/complaints?${new URLSearchParams({ make: v.make, model: v.model, year: String(v.year) })}`);
  if (!res.ok) throw new Error('NHTSA is not responding');
  return res.json();
}

export async function fetchReliability(params: Record<string, string | number | null | undefined>) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v) qs.set(k, String(v)); });
  const res = await fetch(`/api/reliability?${qs}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || 'Could not load the reliability report.');
  return data;
}
