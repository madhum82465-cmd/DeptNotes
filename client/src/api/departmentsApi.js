import api from './axios';

export async function fetchDepartments(includeInactive = false) {
  const { data } = await api.get('/departments', {
    params: includeInactive ? { includeInactive: true } : undefined,
  });
  return data.departments;
}

export async function createDepartment(payload) {
  const { data } = await api.post('/departments', payload);
  return data.department;
}

export async function updateDepartment(id, payload) {
  const { data } = await api.patch(`/departments/${id}`, payload);
  return data.department;
}
