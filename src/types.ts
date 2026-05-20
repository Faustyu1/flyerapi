/**
 * Type definitions for FlyerAPI
 */

export interface CustomMessage {
  rows?: number;
  text?: string;
  button_bot?: string;
  button_channel?: string;
  button_url?: string;
  button_boost?: string;
  button_fp?: string;
}

/** `signature` is always present; additional fields are dynamic and API-defined. */
export interface Task {
  signature: string;
  [key: string]: unknown;
}

export interface ApiResponse<T = unknown> {
  skip?: boolean;
  result?: T;
  error?: string;
  warning?: string;
  info?: string;
}

/** Options passed to fetch(). `method`, `body`, and `headers` are managed internally. */
export type RequestOptions = Omit<RequestInit, 'method' | 'body' | 'headers'>;
