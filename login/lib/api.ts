// Authentication API Client for Multani POS Login Gateway

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  '/api';

export interface LoginResponse {
  message: string;
  token: string;
  role: 'Admin' | 'Cashier' | 'Chef' | string;
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    department?: string;
    employee_code?: string;
  };
}

export async function loginUser(email: string, password: string): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    let errorMsg = `Login failed with status ${response.status}`;
    try {
      const err = await response.json();
      if (err.message) errorMsg = err.message;
      else if (err.errors) {
        errorMsg = Object.values(err.errors).flat().join(', ');
      }
    } catch {
      // ignore
    }
    throw new Error(errorMsg);
  }

  const data: LoginResponse = await response.json();

  // Persist session into browser localStorage
  if (typeof window !== 'undefined') {
    localStorage.setItem('token', data.token);
    localStorage.setItem('role', data.role);
    localStorage.setItem('user', JSON.stringify(data.user));
  }

  return data;
}
