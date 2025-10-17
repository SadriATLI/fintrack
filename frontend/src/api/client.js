const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

async function refreshTokens() {
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  });

  if (!response.ok) {
    return false;
  }

  return true;
}

function normaliseRequestOptions(options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const config = {
    ...options,
    credentials: 'include',
    headers,
  };

  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    config.body = JSON.stringify(options.body);
  }

  return config;
}

export async function apiFetch(path, options = {}, retry = true) {
  const response = await fetch(`${API_BASE_URL}${path}`, normaliseRequestOptions(options));

  if (response.status === 401 && retry) {
    const refreshed = await refreshTokens();
    if (refreshed) {
      return apiFetch(path, options, false);
    }
  }

  return response;
}

export { API_BASE_URL };
