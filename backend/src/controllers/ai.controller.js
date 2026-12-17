import { getPackagingRecommendations } from '../services/ai.service.js';

export async function createPackagingRecommendation(request, response) {
  const recommendation = await getPackagingRecommendations(request.body);
  response.json({ success: true, data: recommendation });
}
