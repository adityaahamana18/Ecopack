import apiClient from './apiClient.js';

export async function createQuotation(payload) {
  const response = await apiClient.post('/quotations', payload);
  return response.data;
}

export async function fetchQuotations(params, config = {}) {
  const response = await apiClient.get('/quotations', { params, ...config });
  return response.data;
}

export async function fetchQuotation(quotationNumber, config = {}) {
  const response = await apiClient.get(`/quotations/${encodeURIComponent(quotationNumber)}`, config);
  return response.data;
}
