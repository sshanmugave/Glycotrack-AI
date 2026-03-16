// ============================================
// GlycoTrack AI - Insights Service
// ============================================

import API from './api';

export const insightsService = {
  getInsights: () => API.get('/insights'),
};
