import NodeCache from 'node-cache';
import type { CustomMessage, Task, ApiResponse, RequestOptions } from './types';

// Export types
export type { CustomMessage, Task, ApiResponse, RequestOptions } from './types';

/**
 * Custom API Error
 */
export class APIError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'APIError';
  }
}

/**
 * FlyerAPI Client
 * https://api.flyerservice.io/redoc
 */
export class Flyer {
  private key: string;
  private debug: boolean;
  private serviceShutdownTimeout: number = 5;
  private requestOptions: RequestOptions;
  private cache: NodeCache;
  private serviceShutdown: number = 0;

  /**
   * Initialize FlyerAPI client
   * @param key - API key
   * @param debug - Enable debug mode
   * @param requestOptions - Additional request options
   */
  constructor(key: string, debug: boolean = false, requestOptions: RequestOptions = {}) {
    if (typeof key !== 'string') {
      throw new TypeError('key must be a string');
    }

    this.key = key;
    this.debug = debug;
    this.requestOptions = requestOptions;

    // Cache with 60 seconds TTL
    const serviceCacheAnswer = 60;
    this.cache = new NodeCache({ stdTTL: serviceCacheAnswer, maxKeys: 10000 });
  }

  /**
   * Make HTTP request to API
   */
  private async request(method: string, params: Record<string, any> = {}): Promise<ApiResponse> {
    const url = `https://api.flyerservice.io/${method}`;
    const headers = {
      'Content-Type': 'application/json',
    };
    const data = {
      key: this.key,
      ...params,
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
        ...this.requestOptions,
      });

      const result = (await response.json()) as ApiResponse;

      if (this.debug) {
        console.log(result);
      }

      // Log response details
      if (result.error) {
        console.error(`[FlyerAPI Error] ${result.error}`);
      } else if (result.warning) {
        console.warn(`[FlyerAPI Warning] ${result.warning}`);
      } else if (result.info) {
        console.info(`[FlyerAPI Info] ${result.info}`);
      }

      return result;
    } catch (error) {
      if (error instanceof TypeError && error.message.includes('fetch')) {
        // Network error - treat as service shutdown
        this.serviceShutdown = Date.now() / 1000;
      }
      throw error;
    }
  }

  /**
   * Get bot info
   * @returns Bot information
   */
  async getMe(): Promise<ApiResponse> {
    return await this.request('get_me');
  }

  /**
   * Check user subscription status
   * @param userId - User ID
   * @param languageCode - Language code of user
   * @param message - Custom message
   * @returns True if subscribed, False otherwise
   */
  async check(
    userId: number,
    languageCode?: string | null,
    message?: CustomMessage
  ): Promise<boolean> {
    if (!this.key) {
      return true;
    }

    if (typeof userId !== 'number') {
      console.error(`[FlyerAPI] user_id must be an integer, got ${typeof userId}`);
      return true;
    }

    // Chat is not private
    if (userId < 0) {
      console.error('[FlyerAPI] The id is not private');
      return true;
    }

    // If the server is not responding
    const currentTime = Date.now() / 1000;
    if (this.serviceShutdown + this.serviceShutdownTimeout >= currentTime) {
      return true;
    }

    // If cached response
    if (this.cache.get(userId.toString()) === true) {
      return true;
    }

    const params: Record<string, any> = { user_id: userId };
    if (typeof languageCode === 'string') {
      params.language_code = languageCode;
    }
    if (message && Object.keys(message).length > 0) {
      params.message = message;
    }

    try {
      const result = await this.request('check', params);

      // Calling an exception
      if (result.skip === undefined && result.error) {
        throw new APIError(result.error);
      }

      // If response is True, writing in cache
      if (result.skip === true && !result.error) {
        this.cache.set(userId.toString(), true);
      }

      return result.skip === true;
    } catch (error) {
      // The server is not responding or another error
      if (error instanceof TypeError || error instanceof Error) {
        if (error.message.includes('fetch') || error instanceof TypeError) {
          this.serviceShutdown = Date.now() / 1000;
        }
        console.error(`[FlyerAPI] Request error: ${error.message}`);
      }
      return true;
    }
  }

  /**
   * Get tasks for user
   * @param userId - User ID
   * @param languageCode - Language code of user
   * @param limit - The maximum number of resources to search for
   * @returns List of tasks
   */
  async getTasks(
    userId: number,
    languageCode?: string | null,
    limit?: number | null
  ): Promise<Task[]> {
    if (!this.key) {
      return [];
    }

    if (typeof userId !== 'number') {
      console.error(`[FlyerAPI] user_id must be an integer, got ${typeof userId}`);
      return [];
    }

    // Chat is not private
    if (userId < 0) {
      console.error('[FlyerAPI] The id is not private');
      return [];
    }

    // If the server is not responding
    const currentTime = Date.now() / 1000;
    if (this.serviceShutdown + this.serviceShutdownTimeout >= currentTime) {
      return [];
    }

    const params: Record<string, any> = { user_id: userId };
    if (typeof languageCode === 'string') {
      params.language_code = languageCode;
    }
    if (typeof limit === 'number') {
      params.limit = limit;
    }

    try {
      const result = await this.request('get_tasks', params);

      // Calling an exception
      if (!result.result && result.error) {
        throw new APIError(result.error);
      }

      return result.result || [];
    } catch (error) {
      // The server is not responding or another error
      if (error instanceof TypeError || error instanceof Error) {
        if (error.message.includes('fetch') || error instanceof TypeError) {
          this.serviceShutdown = Date.now() / 1000;
        }
        console.error(`[FlyerAPI] Request error: ${error.message}`);
      }
      return [];
    }
  }

  /**
   * Check task status
   * @param userId - User ID
   * @param signature - The signature of the resource for identification
   * @returns Resource status or null
   */
  async checkTask(userId: number, signature: string): Promise<string | null> {
    if (!this.key) {
      return null;
    }

    if (typeof userId !== 'number') {
      console.error(`[FlyerAPI] user_id must be an integer, got ${typeof userId}`);
      return null;
    }

    // Chat is not private
    if (userId < 0) {
      console.error('[FlyerAPI] The id is not private');
      return null;
    }

    const params: Record<string, any> = { user_id: userId, signature };

    try {
      const result = await this.request('check_task', params);

      // Calling an exception
      if (!result.result && result.error) {
        throw new APIError(result.error);
      }

      return result.result || null;
    } catch (error) {
      // The server is not responding or another error
      if (error instanceof TypeError || error instanceof Error) {
        if (error.message.includes('fetch') || error instanceof TypeError) {
          this.serviceShutdown = Date.now() / 1000;
        }
        console.error(`[FlyerAPI] Request error: ${error.message}`);
      }
      return null;
    }
  }

  /**
   * Get completed tasks for user
   * @param userId - User ID
   * @returns Completed tasks or null
   */
  async getCompletedTasks(userId: number): Promise<Record<string, any> | null> {
    if (!this.key) {
      return null;
    }

    if (typeof userId !== 'number') {
      console.error(`[FlyerAPI] user_id must be an integer, got ${typeof userId}`);
      return null;
    }

    // Chat is not private
    if (userId < 0) {
      console.error('[FlyerAPI] The id is not private');
      return null;
    }

    // If the server is not responding
    const currentTime = Date.now() / 1000;
    if (this.serviceShutdown + this.serviceShutdownTimeout >= currentTime) {
      return null;
    }

    const params: Record<string, any> = { user_id: userId };

    try {
      const result = await this.request('get_completed_tasks', params);

      // Calling an exception
      if (!result.result && result.error) {
        throw new APIError(result.error);
      }

      return result.result || null;
    } catch (error) {
      // The server is not responding or another error
      if (error instanceof TypeError || error instanceof Error) {
        if (error.message.includes('fetch') || error instanceof TypeError) {
          this.serviceShutdown = Date.now() / 1000;
        }
        console.error(`[FlyerAPI] Request error: ${error.message}`);
      }
      return null;
    }
  }
}

