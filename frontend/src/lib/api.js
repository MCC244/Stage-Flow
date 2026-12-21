// HTTP client for the StageFlow REST API. Authentication relies on the Spring Security session cookie;
// every state-changing request carries the CSRF token obtained from /api/csrf.

let csrf = null;

class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

async function loadCsrf() {
  const res = await fetch('/api/csrf', { credentials: 'same-origin', headers: { Accept: 'application/json' } });
  if (!res.ok) throw new ApiError(res.status, 'Session indisponible. Rechargez la page.');
  csrf = await res.json();
  return csrf;
}

async function send(method, url, { json, form } = {}) {
  const headers = { Accept: 'application/json' };
  if (method !== 'GET') {
    const token = csrf ?? (await loadCsrf());
    headers[token.headerName] = token.token;
  }
  let body;
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(json);
  } else if (form) {
    body = new URLSearchParams(form);
  }
  return fetch(url, { method, headers, body, credentials: 'same-origin' });
}

async function readError(res) {
  let data = null;
  try {
    data = await res.json();
  } catch {
    // Not a JSON body (e.g. an HTML error page).
  }
  const fallback = {
    400: 'Requête invalide.',
    401: 'Votre session a expiré. Reconnectez-vous.',
    403: 'Action non autorisée pour votre profil.',
    404: 'Élément introuvable.',
    409: 'Action impossible dans l’état actuel du stage.',
  }[res.status] ?? 'Le serveur n’a pas pu traiter la demande.';
  return new ApiError(res.status, data?.detail || fallback, data?.errors ?? {});
}

export async function request(method, path, json) {
  let res = await send(method, `/api${path}`, { json });
  if (res.status === 403 && method !== 'GET') {
    // The CSRF token rotates when the session changes: refresh it once and retry.
    csrf = null;
    res = await send(method, `/api${path}`, { json });
  }
  if (res.status === 401) window.dispatchEvent(new Event('stageflow:unauthorized'));
  if (!res.ok) throw await readError(res);
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  del: (path) => request('DELETE', path),
};

export async function login(email, password) {
  csrf = null;
  const res = await send('POST', '/login', { form: { username: email, password } });
  csrf = null; // a new token is issued once authenticated
  if (!res.ok) throw await readError(res);
}

export async function logout() {
  try {
    await send('POST', '/logout');
  } finally {
    csrf = null;
  }
}
