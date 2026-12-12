import api from './axios';

export async function fetchAdminUsers(params = {}) {
  const { data } = await api.get('/admin/users', { params });
  return data.users;
}

export async function updateAdminUserStatus(id, payload) {
  const { data } = await api.patch(`/admin/users/${id}/status`, payload);
  return data.user;
}
