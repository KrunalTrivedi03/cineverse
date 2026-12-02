import { useQuery } from '@tanstack/react-query';
import { create, isAxiosError, isCancel, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { useCallback, useEffect, useState } from 'react';

export const origin = (process.env.EXPO_PUBLIC_API_BASE_URL || process.env.EXPO_PUBLIC_API_URL || 'https://cineverse-9lfi.onrender.com').replace(/\/+$/, '').replace(/\/api$/, '');

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly requiresOtp = false) {
    super(message);
  }
}

type RequestOptions = {
  token?: string | null; method?: string; body?: object; signal?: AbortSignal;
};
type AuthConfig = { nowToken?: string | null; nowRetried?: boolean };
type TokenHandler = { current: (token: string) => string; refresh: (token: string) => Promise<string> };
let tokenHandler: TokenHandler | undefined;

const client = create({ baseURL: origin + '/api', timeout: 30_000, headers: { Accept: 'application/json' } });

export function registerTokenHandler(handler: TokenHandler) {
  tokenHandler = handler;
  return () => { if (tokenHandler === handler) tokenHandler = undefined; };
}

client.interceptors.request.use((request: InternalAxiosRequestConfig & AuthConfig) => {
  if (request.nowToken) {
    const token = tokenHandler?.current(request.nowToken) ?? request.nowToken;
    request.nowToken = token;
    request.headers.set('Authorization', 'Bearer ' + token);
  }
  return request;
});

client.interceptors.response.use(undefined, async (error: unknown) => {
  if (!isAxiosError(error) || isCancel(error)) throw error;
  const request = error.config as (InternalAxiosRequestConfig & AuthConfig) | undefined;
  const status = error.response?.status;
  if (status === 401 && request?.nowToken && !request.nowRetried && !request.signal?.aborted && tokenHandler) {
    const token = await tokenHandler.refresh(request.nowToken);
    return client({ ...request, nowToken: token, nowRetried: true } as AxiosRequestConfig & AuthConfig);
  }
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') throw new ApiError('The server took too long to respond.', 408);
  const data = error.response?.data as { message?: string; requiresOTP?: boolean } | undefined;
  throw new ApiError(data?.message || 'Could not load data from NOW.', status ?? 0, data?.requiresOTP);
});

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const config: AxiosRequestConfig & AuthConfig = {
    url: path, method: options.method, data: options.body, signal: options.signal, nowToken: options.token,
    headers: options.body instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  };
  const response = await client<T>(config);
  if (typeof response.data === 'string') throw new ApiError('NOW returned an unexpected response.', response.status);
  return response.data;
}

const catalogue = /^\/(movies|web-shows|events|tours|artists|offers|cities|districts|search|play\/(venues|activities))(?:[/?]|$)/;

export function useResource<T>(path: string | null, token?: string | null) {
  const resource = useQuery({
    queryKey: ['now', path, token ?? null],
    queryFn: ({ signal }) => api<T>(path!, { signal, token }),
    enabled: !!path,
    staleTime: path && !token && catalogue.test(path) ? 300_000 : 0,
    retry: (count, error) => count < 2 && error instanceof ApiError &&
      (error.status === 0 || error.status === 408 || error.status >= 500),
    retryDelay: (attempt) => 500 * 2 ** attempt,
  });
  const { refetch, isFetching } = resource;
  const retry = useCallback(() => { if (path) void refetch({ cancelRefetch: false }); }, [path, refetch]);
  const request = JSON.stringify([path, resource.dataUpdatedAt, resource.errorUpdatedAt]);
  const [warmingRequest, setWarmingRequest] = useState<string>();
  useEffect(() => {
    if (!isFetching) return;
    const timer = setTimeout(() => setWarmingRequest(request), 4_000);
    return () => clearTimeout(timer);
  }, [isFetching, request]);

  return {
    data: resource.data, error: resource.error?.message,
    status: resource.error instanceof ApiError ? resource.error.status : undefined,
    loading: !!path && resource.isPending, refreshing: isFetching, warming: isFetching && warmingRequest === request, retry,
  };
}

export function assetUrl(path?: string) {
  if (!path) return undefined;
  return /^https?:\/\//i.test(path) ? path : origin + '/' + path.replace(/^\/+/, '');
}

/**
 * Ask Cloudinary for a right-sized, compressed copy of an image. Full-size originals are the most common
 * cause of scroll jank, because every card has to decode a multi-megapixel bitmap. URLs that are not
 * plain Cloudinary uploads (or already carry a transformation) are returned unchanged.
 */
export function optimizeImage(uri: string | undefined, width: number) {
  if (!uri || !/^https:\/\/res\.cloudinary\.com\//.test(uri)) return uri;
  const match = uri.match(/^(.*\/image\/upload\/)(.*)$/);
  if (!match) return uri;
  const first = match[2].split('/')[0];
  if (/^[a-z]{1,3}_[^/]+/.test(first)) return uri; // a transformation is already present
  return match[1] + 'f_auto,q_auto,w_' + Math.round(width) + '/' + match[2];
}

export function movieImageUrl(path?: string) {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  const relative = path.replace(/^\/+/, '');
  if (relative.startsWith('uploads/') && !relative.startsWith('uploads/cineverse/')) return assetUrl(relative);
  const cloud = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME || 'duhc0vvqz';
  return 'https://res.cloudinary.com/' + cloud + '/image/upload/' + relative.replace(/^uploads\//, '');
}
