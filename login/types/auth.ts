export type UserRole = 'admin' | 'manager' | 'cashier' | 'kitchen' | 'delivery';

export interface AuthUser {
  id: string | number;
  name: string;
  email: string;
  username?: string;
  role: UserRole;
  employeeCode?: string;
  avatar?: string;
  status: 'active' | 'inactive';
}

export interface LoginRequest {
  identifier: string; // Accepts email or staff username
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: AuthUser;
  role?: UserRole;
  redirectUrl?: string;
  error?: string;
}

