import {
  DispatchOrder,
  LineDownAlert,
  NetworkPayload,
  NewPartInput,
  Part,
} from '../types/sparelink';

const CACHE_KEYS = {
  parts: 'sparelink_cache_parts_v1',
  alerts: 'sparelink_cache_alerts_v1',
  orders: 'sparelink_cache_orders_v1',
  network: 'sparelink_cache_network_v1',
};

function saveCache<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function loadCache<T>(key: keyof typeof CACHE_KEYS): T | null {
  try {
    const raw = localStorage.getItem(CACHE_KEYS[key]);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function handleJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchParts(params?: {
  q?: string;
  category?: string;
  zone?: string;
}): Promise<Part[]> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set('q', params.q);
  if (params?.category && params.category !== 'All') qs.set('category', params.category);
  if (params?.zone && params.zone !== 'All') qs.set('zone', params.zone);
  const url = qs.toString() ? `/api/parts?${qs.toString()}` : '/api/parts';
  const res = await fetch(url);
  const data = await handleJson<Part[]>(res);
  if (!params?.q && (!params?.category || params.category === 'All') && (!params?.zone || params.zone === 'All')) {
    saveCache(CACHE_KEYS.parts, data);
  }
  return data;
}

export async function createPart(payload: NewPartInput): Promise<Part> {
  const res = await fetch('/api/parts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<Part>(res);
}

export async function createPartsBulk(items: NewPartInput[]): Promise<Part[]> {
  const res = await fetch('/api/parts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  return handleJson<Part[]>(res);
}

export async function updatePart(
  id: number,
  updates: Partial<Pick<Part, 'quantity' | 'price_inr' | 'part_name' | 'is_active'>>
): Promise<Part> {
  const res = await fetch('/api/parts', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...updates }),
  });
  return handleJson<Part>(res);
}

export async function deletePart(id: number): Promise<void> {
  const res = await fetch('/api/parts', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  });
  await handleJson(res);
}

export async function fetchAlerts(): Promise<LineDownAlert[]> {
  const res = await fetch('/api/alerts');
  const data = await handleJson<LineDownAlert[]>(res);
  saveCache(CACHE_KEYS.alerts, data);
  return data;
}

export async function createAlert(payload: {
  part_query: string;
  part_number?: string;
  category: string;
  zone: string;
  requester_factory: string;
  requester_phone: string;
  notes?: string;
  radius_km?: number;
}): Promise<LineDownAlert> {
  const res = await fetch('/api/alerts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<LineDownAlert>(res);
}

export async function updateAlert(
  id: number,
  updates: Partial<Pick<LineDownAlert, 'status' | 'matched_supplier' | 'responses_count'>>
): Promise<LineDownAlert> {
  const res = await fetch('/api/alerts', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...updates }),
  });
  return handleJson<LineDownAlert>(res);
}

export async function fetchOrders(): Promise<DispatchOrder[]> {
  const res = await fetch('/api/orders');
  const data = await handleJson<DispatchOrder[]>(res);
  saveCache(CACHE_KEYS.orders, data);
  return data;
}

export async function createOrder(payload: {
  part_id?: number;
  part_name: string;
  part_number: string;
  category: string;
  quantity: number;
  unit_price_inr: number;
  seller_name: string;
  seller_phone: string;
  pickup_location: string;
  buyer_factory: string;
  buyer_gate: string;
  buyer_zone: string;
  eta_mins: number;
}): Promise<DispatchOrder> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<DispatchOrder>(res);
}

export async function updateOrderStep(
  id: number,
  status_step: 1 | 2 | 3 | 4,
  eta_mins?: number
): Promise<DispatchOrder> {
  const res = await fetch('/api/orders', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, status_step, eta_mins }),
  });
  return handleJson<DispatchOrder>(res);
}

export async function fetchNetwork(): Promise<NetworkPayload> {
  const res = await fetch('/api/network');
  const data = await handleJson<NetworkPayload>(res);
  saveCache(CACHE_KEYS.network, data);
  return data;
}
