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

export interface Task {
  signature: string;
  [key: string]: any;
}

export interface ApiResponse {
  skip?: boolean;
  result?: any;
  error?: string;
  warning?: string;
  info?: string;
}

export interface RequestOptions {
  timeout?: number;
  [key: string]: any;
}

