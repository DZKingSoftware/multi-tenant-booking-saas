
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Staff {
  id: string;
  name: string;
  email: string;
  role: string;
  tenantId: string;
}

interface AuthState {
  token: string | null;
  staff: Staff | null;
  isAuthenticated: boolean;
  login: (token: string, staff: Staff) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      staff: null,
      isAuthenticated: false,

      login: (token: string, staff: Staff) => {
        localStorage.setItem('token', token);
        set({ token, staff, isAuthenticated: true });
      },

      logout: () => {
        localStorage.removeItem('token');
        set({ token: null, staff: null, isAuthenticated: false });
      },
    }),
    {
      name: 'auth-storage',
    }
  )
);
