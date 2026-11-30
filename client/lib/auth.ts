
const USER_KEY = "user";

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  role?: "student" | "recruiter" | "admin";
}

export const getStoredUser = (): StoredUser | null => {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setStoredUser = (user: StoredUser): void => {
  if (typeof window === "undefined") return;

  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const removeStoredUser = (): void => {
  if (typeof window === "undefined") return;

  localStorage.removeItem(USER_KEY);
};

export const clearAuth = (): void => {
  if (typeof window === "undefined") return;

  // Remove any old JWT left by the previous authentication system.
  localStorage.removeItem("token");
  removeStoredUser();
};

export const isAuthenticated = (): boolean => {
  // Client-side cache is not proof of authentication.
  // The server verifies the HttpOnly cookie through /api/auth/me.
  return false;
};
