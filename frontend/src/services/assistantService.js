import apiClient from './apiClient.js';

export async function fetchPackagingRecommendations(payload, config = {}) {
  const response = await apiClient.post('/ai/recommendations', payload, config);
  return response.data;
}
