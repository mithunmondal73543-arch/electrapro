import { apiGet } from './apiClient.ts';
import type { DashboardOverviewResponse } from '../types/index.ts';

export interface BackendHealthStatus {
  status: string;
  service: string;
  timestamp: string;
  environment: string;
  geminiConfigured: boolean;
  databaseConnected: boolean;
}

export async function fetchDashboardOverview(
  mode: 'live' | 'sample',
  signal?: AbortSignal
): Promise<DashboardOverviewResponse> {
  return apiGet<DashboardOverviewResponse>(`/api/dashboard/overview?mode=${mode}`, signal);
}

export async function fetchBackendHealth(signal?: AbortSignal): Promise<BackendHealthStatus> {
  return apiGet<BackendHealthStatus>('/api/health', signal);
}
