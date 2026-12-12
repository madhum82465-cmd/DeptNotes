import api, { ensureCsrfToken } from './axios';

export async function initCsrf() {
  return ensureCsrfToken();
}

export async function registerUser(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data;
}

export async function loginUser(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data;
}

export async function logoutUser() {
  const { data } = await api.post('/auth/logout');
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/auth/me');
  return data;
}

export async function changePassword(payload) {
  const { data } = await api.post('/auth/change-password', payload);
  return data;
}
