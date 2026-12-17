import apiClient from './apiClient.js';

async function get(path, config = {}) {
  const response = await apiClient.get(path, config);
  return response.data;
}

async function post(path, payload) {
  const response = await apiClient.post(path, payload);
  return response.data;
}

async function patch(path, payload) {
  const response = await apiClient.patch(path, payload);
  return response.data;
}

async function remove(path) {
  const response = await apiClient.delete(path);
  return response.data;
}

export const fetchAdminDashboard = (config) => get('/admin/dashboard', config);
export const fetchAdminProducts = (params, config = {}) => get('/admin/products', { params, ...config });
export const fetchAdminCategories = (config) => get('/admin/products/categories', config);
export const createAdminProduct = (payload) => post('/admin/products', payload);
export const updateAdminProduct = (id, payload) => patch(`/admin/products/${encodeURIComponent(id)}`, payload);
export const deactivateAdminProduct = (id) => remove(`/admin/products/${encodeURIComponent(id)}`);
export const fetchAdminOrders = (params, config = {}) => get('/admin/orders', { params, ...config });
export const updateAdminOrderStatus = (number, status) => patch(`/admin/orders/${encodeURIComponent(number)}/status`, { status });
export const fetchAdminQuotations = (params, config = {}) => get('/admin/quotations', { params, ...config });
export const fetchAdminQuotation = (number, config) => get(`/admin/quotations/${encodeURIComponent(number)}`, config);
export const updateAdminQuotationStatus = (number, status) => patch(`/admin/quotations/${encodeURIComponent(number)}/status`, { status });
export const fetchAdminInventory = (params, config = {}) => get('/admin/inventory', { params, ...config });
export const updateAdminInventory = (id, payload) => patch(`/admin/products/${encodeURIComponent(id)}/inventory`, payload);
