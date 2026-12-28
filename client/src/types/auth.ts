export type UserRole = 'admin' | 'devops' | 'developer' | 'viewer';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  isOnline: boolean;
  activeIncidents?: number;
  createdAt?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}
