import apiClient from './apiClient.js';

export async function createOrder(payload) {
  const response = await apiClient.post('/orders', payload);
  return response.data;
}

export async function fetchOrders(params, config = {}) {
  const response = await apiClient.get('/orders', { params, ...config });
  return response.data;
}

export async function fetchOrder(orderNumber, config = {}) {
  const response = await apiClient.get(`/orders/${encodeURIComponent(orderNumber)}`, config);
  return response.data;
}
