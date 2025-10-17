import { apiFetch } from './client.js';

function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return;
    }
    query.set(key, value);
  });
  const queryString = query.toString();
  return queryString ? `?${queryString}` : '';
}

async function handleJson(response) {
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const message = errorBody.message || 'İstek başarısız';
    throw new Error(message);
  }
  return response.json();
}

export async function getAccounts() {
  const response = await apiFetch('/finance/accounts');
  return handleJson(response);
}

export async function createAccount(payload) {
  const response = await apiFetch('/finance/accounts', {
    method: 'POST',
    body: payload,
  });
  return handleJson(response);
}

export async function getAccount(accountId) {
  const response = await apiFetch(`/finance/accounts/${accountId}`);
  return handleJson(response);
}

export async function updateAccount(accountId, payload) {
  const response = await apiFetch(`/finance/accounts/${accountId}`, {
    method: 'PUT',
    body: payload,
  });
  return handleJson(response);
}

export async function deleteAccount(accountId) {
  const response = await apiFetch(`/finance/accounts/${accountId}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const message = errorBody.message || 'Hesap silinemedi';
    throw new Error(message);
  }
}

export async function getAccountMovements(accountId, params) {
  const response = await apiFetch(`/finance/accounts/${accountId}/movements${buildQuery(params)}`);
  return handleJson(response);
}

export async function createMovement(accountId, payload) {
  const response = await apiFetch(`/finance/accounts/${accountId}/movements`, {
    method: 'POST',
    body: payload,
  });
  return handleJson(response);
}

export async function deleteMovement(movementId) {
  const response = await apiFetch(`/finance/movements/${movementId}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || 'Hareket silinemedi');
  }
}

export async function createTransfer(payload) {
  const response = await apiFetch('/finance/transfers', {
    method: 'POST',
    body: payload,
  });
  return handleJson(response);
}

export async function getCategories() {
  const response = await apiFetch('/finance/categories');
  return handleJson(response);
}

export async function createCategory(payload) {
  const response = await apiFetch('/finance/categories', {
    method: 'POST',
    body: payload,
  });
  return handleJson(response);
}

export async function updateCategoryRequest(categoryId, payload) {
  const response = await apiFetch(`/finance/categories/${categoryId}`, {
    method: 'PUT',
    body: payload,
  });
  return handleJson(response);
}

export async function deleteCategoryRequest(categoryId) {
  const response = await apiFetch(`/finance/categories/${categoryId}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || 'Kategori silinemedi');
  }
}

export async function exportStatement(accountId, format, params) {
  const query = buildQuery({ ...params, format });
  const response = await apiFetch(`/finance/accounts/${accountId}/statement/export${query}`, {
    method: 'GET',
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || 'Dışa aktarma başarısız');
  }
  return response;
}
