import { Platform } from 'react-native';
import { ApiErrorPayload, ValidationErrorDetailItem } from './types';

function resolveBaseHttpUrl(): string {
  const envUrl =
    typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL
      ? process.env.EXPO_PUBLIC_API_URL
      : undefined;

  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    const host = window.location.hostname;
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:8000`;
    }
  }

  return 'http://localhost:8000';
}

export const API_BASE_URL = resolveBaseHttpUrl();

export function getWebSocketUrl(vehicleId: number, token: string): string {
  const wsBase = API_BASE_URL.replace(/^http/i, 'ws');
  return `${wsBase}/api/vehicles/ws/${vehicleId}?token=${encodeURIComponent(token)}`;
}

export function resolveMediaStreamUrl(pathOrUrl: string | undefined, fallbackFile: string): string {
  const target = pathOrUrl || `/media/${fallbackFile}`;
  if (/^https?:\/\//i.test(target)) {
    return target;
  }
  const normalized = target.startsWith('/') ? target : `/${target}`;
  return `${API_BASE_URL}${normalized}`;
}

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly errorTitle: string;

  constructor(statusCode: number, message: string, errorTitle = 'API Error') {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.errorTitle = errorTitle;
  }
}

let currentJwtToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setApiAuthToken(token: string | null): void {
  currentJwtToken = token;
}

export function getApiAuthToken(): string | null {
  return currentJwtToken;
}

export function setOnUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function formatErrorDetail(
  detail: string | ValidationErrorDetailItem[] | undefined,
  fallbackMessage: string
): string {
  if (!detail) {
    return fallbackMessage;
  }
  if (typeof detail === 'string') {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => (item.field ? `${item.field}: ${item.message}` : item.message))
      .join(' • ');
  }
  return fallbackMessage;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  skipAuth?: boolean;
  suppressUnauthorizedLogout?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = 'GET',
    body,
    skipAuth = false,
    suppressUnauthorizedLogout = false,
  } = options;

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (!skipAuth && currentJwtToken) {
    headers.Authorization = `Bearer ${currentJwtToken}`;
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiClientError(
      0,
      `Brak połączenia z serwerem backendu (${API_BASE_URL}). Upewnij się, że usługa FastAPI jest uruchomiona.`,
      'Network Error'
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let parsedBody: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      parsedBody = await response.json();
    } catch {
      parsedBody = null;
    }
  } else {
    const rawText = await response.text();
    if (rawText) {
      try {
        parsedBody = JSON.parse(rawText);
      } catch {
        parsedBody = { detail: rawText };
      }
    }
  }

  if (!response.ok) {
    const errPayload = (parsedBody ?? {}) as ApiErrorPayload;
    const message = formatErrorDetail(
      errPayload.detail,
      `Błąd zapytania HTTP ${response.status}`
    );

    if (response.status === 401 && !suppressUnauthorizedLogout && unauthorizedHandler) {
      unauthorizedHandler();
    }

    throw new ApiClientError(
      errPayload.status_code ?? response.status,
      message,
      errPayload.error ?? 'HTTP Error'
    );
  }

  return parsedBody as T;
}
