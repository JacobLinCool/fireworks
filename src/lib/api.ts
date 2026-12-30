import type { ErrorCode, Firework, Me, PublicUser } from '../../shared/api';
import type { Recipe } from '../../shared/recipe';
import type { Show } from '../../shared/show';
import type { Key } from '../locales';

export class ApiError extends Error {
  constructor(public code: ErrorCode | 'offline') {
    super(code);
  }
}

/** 錯誤對應的介面文字 */
export const explain = (e: unknown): Key => `err.${e instanceof ApiError ? e.code : 'internal'}`;

let tokenSource: () => Promise<string | null> = async () => null;
export const useToken = (f: typeof tokenSource) => void (tokenSource = f);

async function request<T>(method: string, path: string, body?: unknown, auth = true): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = await tokenSource();
    if (!token) throw new ApiError('unauthorized');
    headers.Authorization = `Bearer ${token}`;
  }
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  } catch {
    throw new ApiError('offline');
  }
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => ({ error: 'internal' }))) as T & { error?: ErrorCode };
  if (!res.ok) throw new ApiError(data.error ?? 'internal');
  return data;
}

/** 分享頁的 HTML 已經內嵌資料，第一次讀取不必發請求 */
function embedded<T extends { id: string }>(id: string): T | null {
  const el = document.getElementById('shared-data');
  if (!el?.textContent) return null;
  const data = JSON.parse(el.textContent) as T;
  if (data.id !== id) return null;
  el.remove();
  return data;
}

export const api = {
  me: () => request<Me>('GET', '/me'),
  rename: (name: string) => request<{ name: string }>('PUT', '/me', { name }),
  saveShow: (show: Show) => request<Show>('PUT', '/me/show', show),
  create: (name: string, recipe: Recipe) => request<Firework>('POST', '/me/fireworks', { name, recipe }),
  update: (id: string, name: string, recipe: Recipe) => request<void>('PUT', `/me/fireworks/${id}`, { name, recipe }),
  remove: (id: string) => request<void>('DELETE', `/me/fireworks/${id}`),
  claim: (id: string) => request<Firework>('PUT', `/me/claims/${id}`),
  unclaim: (id: string) => request<void>('DELETE', `/me/claims/${id}`),
  firework: async (id: string) => embedded<Firework>(id) ?? request<Firework>('GET', `/fireworks/${id}`, undefined, false),
  user: async (id: string) => embedded<PublicUser>(id) ?? request<PublicUser>('GET', `/users/${id}`, undefined, false),
};
