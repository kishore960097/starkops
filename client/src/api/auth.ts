import { apiClient } from './client';
import type { AuthResponse, User } from '../types/auth';

export async function loginApi(email: string, password: string): Promise<AuthResponse> {
  const res = await apiClient.post<{ success: true; data: AuthResponse }>('/auth/login', {
    email,
    password,
  });
  return res.data.data;
}

export async function getMeApi(): Promise<User> {
  const res = await apiClient.get<{ success: true; data: { user: User } }>('/auth/me');
  return res.data.data.user;
}

export async function updateMeApi(payload: { name?: string; title?: string }): Promise<User> {
  const res = await apiClient.patch<{ success: true; data: { user: User } }>('/auth/me', payload);
  return res.data.data.user;
}
