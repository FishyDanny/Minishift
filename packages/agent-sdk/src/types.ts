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
  /**
   * The response body, when the API sent one. A refused bulk assignment, for
   * example, carries a `results` entry for every item here.
   */
  details?: unknown;

  constructor(
    message: string,
    status: number,
    code: string,
    details?: unknown,
  ) {
    super(message);
    this.name = 'MinishiftApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** The fields of an error body the client reads its message from. */
export interface ApiErrorBody {
  error?: string;
  message?: string;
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
