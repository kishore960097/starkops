export type UserRole = 'admin' | 'devops' | 'developer' | 'viewer';

export interface AuthUserPayload {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
    }
  }
}
