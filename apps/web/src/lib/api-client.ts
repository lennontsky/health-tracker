/**
 * Cliente HTTP minimalista e tipado para a API do Health Tracker.
 * Usa caminhos relativos (`/api/...`) que são redirecionados pelo proxy
 * do Vite em dev, e devem ser servidos pelo mesmo host/porta em produção.
 */

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options;

  const isFormData = body instanceof FormData;
  const hasBody = body !== undefined;

  const response = await fetch(path, {
    ...rest,
    headers: {
      ...(hasBody && !isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: isFormData ? body : hasBody ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload && 'message' in payload && payload.message
        ? String((payload as { message: unknown }).message)
        : typeof payload === 'object' && payload && 'error' in payload && payload.error
        ? String((payload as { error: unknown }).error)
        : `Request failed with status ${response.status}`;

    const details =
      typeof payload === 'object' && payload && 'details' in payload
        ? (payload as { details: unknown }).details
        : undefined;
    throw new ApiError(response.status, message, details);
  }

  return payload as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string, options?: { body?: unknown; data?: unknown }) =>
    request<T>(path, { method: 'DELETE', body: options?.body ?? options?.data }),
};
