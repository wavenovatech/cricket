// Types for the copied shared/api.js.
export class ApiError extends Error {
  constructor(status: number, message: string, fields?: Record<string, string>, details?: Record<string, unknown>);
  status: number;
  fields: Record<string, string>;
  details: Record<string, unknown>;
}
type Params = Record<string, string | number | boolean | null | undefined>;
export interface Api {
  root: string;
  get<T = any>(path: string, params?: Params): Promise<T>;
  post<T = any>(path: string, body?: unknown): Promise<T>;
  patch<T = any>(path: string, body?: unknown): Promise<T>;
  put<T = any>(path: string, body?: unknown): Promise<T>;
  del<T = any>(path: string): Promise<T>;
  upload(file: unknown, folder?: string): Promise<string>;
}
export function createApi(opts: {
  baseUrl: string;
  getToken?: () => string | null;
  onUnauthorized?: () => void;
}): Api;
