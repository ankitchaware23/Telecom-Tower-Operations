const API_BASE = import.meta.env.VITE_API_URL || '';

function buildQuery(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '' && val !== 'All') {
      params.set(key, String(val));
    }
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  getHealth: () => request('/api/health'),
  getFilters: () => request('/api/filters'),
  getDashboard: (filters) => request(`/api/dashboard${buildQuery(filters)}`),
  getMapTowers: (filters, limit = 650) =>
    request(`/api/towers/map${buildQuery({ ...filters, limit })}`),
  getTowers: (params) => request(`/api/towers${buildQuery(params)}`),
  getSchema: () => request('/api/schema'),
  runPipeline: () => request('/api/pipeline/run', { method: 'POST' }),
};
