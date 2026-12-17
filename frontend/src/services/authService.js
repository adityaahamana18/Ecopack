import apiClient from './apiClient.js';

export async function registerCustomer(payload) {
  const response = await apiClient.post('/auth/register', payload);
  return response.data;
}

export async function loginCustomer(payload) {
  const response = await apiClient.post('/auth/login', payload);
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me');
  return response.data;
}

export async function logoutCustomer() {
  const response = await apiClient.post('/auth/logout');
  return response.data;
}
