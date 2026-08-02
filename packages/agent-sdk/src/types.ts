/**
 * Generic API response envelope used by most Minishift endpoints.
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  count?: number;
}

/**
 * Structured error from the Minishift API.
 */
export class MinishiftApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'MinishiftApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Options for constructing a MinishiftClient.
 */
export interface MinishiftClientOptions {
  /** Base URL of the Minishift API (e.g. http://localhost:3080) */
  baseUrl: string;
  /** API key in msk_ format */
  apiKey: string;
  /** Request timeout in milliseconds (default 30000) */
  timeout?: number;
}
