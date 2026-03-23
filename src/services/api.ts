const BASE = import.meta.env.VITE_API_URL;

// ─── Rich API error ───────────────────────────────────────────────────────────

export class ApiError extends Error {
  status: number;
  code:   string | undefined;
  data:   unknown;

  constructor(message: string, status: number, code?: string, data?: unknown) {
    super(message);
    this.name   = 'ApiError';
    this.status = status;
    this.code   = code;
    this.data   = data;
  }
}

// ─── Core fetch wrapper ───────────────────────────────────────────────────────

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res  = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const body = await res.json();

  if (!res.ok) {
    throw new ApiError(
      body?.message ?? 'Une erreur est survenue',
      res.status,
      body?.code,   // ← preserves ACCOUNT_NOT_ACTIVATED etc.
      body?.data,   // ← preserves { email } etc.
    );
  }

  return body;
}

async function upload<T>(path: string, formData: FormData): Promise<T> {
  const res  = await fetch(`${BASE}${path}`, {
    method:      'POST',
    credentials: 'include',
    body:        formData,
  });

  const body = await res.json();

  if (!res.ok) {
    throw new ApiError(
      body?.message ?? 'Une erreur est survenue',
      res.status,
      body?.code,
      body?.data,
    );
  }

  return body;
}

// ─── Exports ──────────────────────────────────────────────────────────────────

export const api = {
  get:    <T>(path: string)                  => request<T>(path, { method: 'GET' }),
  post:   <T>(path: string, body: unknown)   => request<T>(path, { method: 'POST',   body: JSON.stringify(body) }),
  put:    <T>(path: string, body: unknown)   => request<T>(path, { method: 'PUT',    body: JSON.stringify(body) }),
  patch:  <T>(path: string, body: unknown)   => request<T>(path, { method: 'PATCH',  body: JSON.stringify(body) }),
  delete: <T>(path: string)                  => request<T>(path, { method: 'DELETE' }),
  upload,
};