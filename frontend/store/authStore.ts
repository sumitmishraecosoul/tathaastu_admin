import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { apiRequest } from "@/lib/api";

interface AuthUser {
  id: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  email: string;
  role: string;
  status: string;
  accountType?: string;
  partnerProfile?: {
    businessName?: string;
    specialization?: string;
    bio?: string;
    website?: string;
  };
}

interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  user: AuthUser | null;
  hasHydrated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  fetchCurrentUser: () => Promise<AuthUser | null>;
  setHasHydrated: (value: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      token: null,
      user: null,
      hasHydrated: false,
      setHasHydrated: (value: boolean) => set({ hasHydrated: value }),
      login: async (email: string, password: string) => {
        const response = await apiRequest<{ success: boolean; token: string; user: AuthUser }>("/auth/login", {
          method: "POST",
          data: { email, password },
        });

        if (!response?.success) {
          throw new Error("Authentication failed");
        }

        set({
          isAuthenticated: true,
          token: response.token,
          user: response.user,
        });
      },
      logout: async () => {
        const token = get().token;
        if (token) {
          try {
            await apiRequest("/auth/logout", {
              method: "POST",
              token,
            });
          } catch (error) {
            console.warn("Logout request failed:", error);
          }
        }

        set({
          isAuthenticated: false,
          token: null,
          user: null,
        });
      },
      fetchCurrentUser: async () => {
        const token = get().token;
        if (!token) {
          return null;
        }

        try {
          const response = await apiRequest<{ success: boolean; user: AuthUser }>("/auth/me", {
            method: "GET",
            token,
          });

          if (!response.success) {
            return null;
          }

          set({
            isAuthenticated: true,
            user: response.user,
          });

          return response.user;
        } catch (error) {
          console.warn("Failed to fetch current user:", error);
          set({
            isAuthenticated: false,
            user: null,
            token: null,
          });
          return null;
        }
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
