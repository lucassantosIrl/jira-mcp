import axios from 'axios';
import axiosRetry from 'axios-retry';
import type { AxiosInstance, AxiosRequestConfig } from 'axios';

export interface HttpClientConfig {
  baseURL: string;
  authToken: string;
  timeoutMs?: number;
  maxRetries?: number;
  retryDelayMs?: number;
}

export function createHttpClient(config: HttpClientConfig): AxiosInstance {
  const instance = axios.create({
    baseURL: config.baseURL,
    timeout: config.timeoutMs ?? 30_000,
    headers: {
      Authorization: `Basic ${config.authToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });

  axiosRetry(instance, {
    retries: config.maxRetries ?? 3,
    retryDelay: (retryCount) => {
      const base = config.retryDelayMs ?? 1_000;
      return base * Math.pow(2, retryCount - 1);
    },
    retryCondition: (error) => {
      if (!error.response) return true;
      return [429, 500, 502, 503, 504].includes(error.response.status);
    },
    onRetry: (retryCount, error) => {
      console.warn(
        `[HTTP] Retry ${retryCount} for ${error.config?.url ?? 'unknown'} — ${error.message}`,
      );
    },
  });

  return instance;
}

export type { AxiosInstance, AxiosRequestConfig };
