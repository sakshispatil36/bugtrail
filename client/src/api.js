// Small fetch wrapper: adds the JWT, parses JSON and throws readable errors
const BASE = import.meta.env.VITE_API_URL || '/api';

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the API running?');
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    // An expired/invalid token on a protected call logs the user out
    if (res.status === 401 && token) window.dispatchEvent(new Event('auth:expired'));
    const err = new Error(data?.message || 'Something went wrong');
    err.status = res.status;
    err.fields = Object.fromEntries((data?.errors || []).map((e) => [e.field, e.message]));
    throw err;
  }
  return data;
}

export const STATUSES = [
  { id: 'todo', label: 'To do' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'in_review', label: 'In review' },
  { id: 'done', label: 'Done' },
];
export const PRIORITIES = ['low', 'medium', 'high', 'critical'];
export const TYPES = ['bug', 'feature', 'task'];
