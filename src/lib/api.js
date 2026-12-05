// copied from shared/api.js, keep in sync
// Shared API client for the website and admin panel (the mobile app keeps a copy in mobile/src/lib).
export class ApiError extends Error {
  constructor(status, message, fields, details) {
    super(message);
    this.status = status;
    this.fields = fields || {};
    this.details = details || {};
  }
}

/**
 * @param {object} opts
 * @param {string} opts.baseUrl          e.g. http://localhost:4000
 * @param {() => string|null} opts.getToken
 * @param {() => void} [opts.onUnauthorized]  called on 401 when a token was sent
 */
export function createApi({ baseUrl, getToken, onUnauthorized }) {
  const root = `${baseUrl.replace(/\/$/, '')}/api`;

  async function request(method, path, body, { raw = false } = {}) {
    const token = getToken?.();
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    let res;
    try {
      res = await fetch(`${root}${path}`, { method, headers, body: payload });
    } catch {
      throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
    }
    if (raw) return res;
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) {
      if (res.status === 401 && token) onUnauthorized?.();
      throw new ApiError(res.status, data?.error || `Request failed (${res.status})`, data?.fields, data?.details);
    }
    return data;
  }

  const withQuery = (path, params) => {
    if (!params) return path;
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));
    const s = q.toString();
    return s ? `${path}?${s}` : path;
  };

  return {
    root,
    get: (path, params) => request('GET', withQuery(path, params)),
    post: (path, body) => request('POST', path, body),
    patch: (path, body) => request('PATCH', path, body),
    put: (path, body) => request('PUT', path, body),
    del: (path) => request('DELETE', path),
    /** Upload an image file; folder: tournaments|teams|players|sponsors|banners|avatars|content. Returns the URL. */
    async upload(file, folder = 'content') {
      const form = new FormData();
      form.append('file', file);
      const { url } = await request('POST', `/uploads?folder=${encodeURIComponent(folder)}`, form);
      return url;
    },
  };
}
