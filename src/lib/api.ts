import type { ErrorCode, Firework, Me, PublicUser } from '../../shared/api';
import type { Recipe } from '../../shared/recipe';
import type { Show } from '../../shared/show';

export class ApiError extends Error {
  constructor(public code: ErrorCode | 'offline') {
    super(code);
  }
}

const MESSAGES: Record<ApiError['code'], string> = {
  unauthorized: '登入已失效，請重新登入',
  bad_request: '內容格式不正確，請檢查後再試',
  not_found: '找不到這個煙火，可能已經被作者刪除',
  limit_reached: '已經達到數量上限，先整理一下煙火箱吧',
  own_firework: '這是你自己做的煙火，不需要領取',
  not_owned: '秀裡有你沒有的煙火，請移除後再儲存',
  rate_limited: '動作太快了，休息一分鐘再試',
  internal: '伺服器出了點問題，請稍後再試',
  offline: '連不上伺服器，請檢查網路後再試',
};
export const explain = (e: unknown) => (e instanceof ApiError ? MESSAGES[e.code] : MESSAGES.internal);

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
