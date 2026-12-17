import apiClient from './apiClient.js';

export async function fetchProducts(params, config = {}) {
  const response = await apiClient.get('/products', { params, ...config });
  return response.data;
}

export async function fetchProductCategories(config = {}) {
  const response = await apiClient.get('/products/categories', config);
  return response.data;
}

export async function fetchProduct(slug, config = {}) {
  const response = await apiClient.get(`/products/${encodeURIComponent(slug)}`, config);
  return response.data;
}
