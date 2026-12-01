import { supabase } from './supabase.js';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, { status = 500, messageEn = '', errors = [] } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.messageEn = messageEn || message;
    this.errors = errors;
  }
}

/**
 * Performs an HTTP request to VITE_API_URL, automatically attaching
 * the active Supabase session Bearer JWT when available.
 */
export async function apiRequest(path, options = {}) {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...options,
    headers,
  });

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  } else {
    const text = await response.text();
    payload = text ? { error: text } : {};
  }

  if (!response.ok) {
    throw new ApiError(payload?.error || `Error ${response.status}`, {
      status: response.status,
      messageEn: payload?.error_en || payload?.error || `Error ${response.status}`,
      errors: Array.isArray(payload?.errors) ? payload.errors : [],
    });
  }

  return payload;
}

export const api = {
  get: (path) => apiRequest(path, { method: 'GET' }),
  post: (path, body) =>
    apiRequest(path, { method: 'POST', body: JSON.stringify(body ?? {}) }),
  patch: (path, body) =>
    apiRequest(path, { method: 'PATCH', body: JSON.stringify(body ?? {}) }),
  delete: (path) => apiRequest(path, { method: 'DELETE' }),
};

