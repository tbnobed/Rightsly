import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useGetMe, User, setAuthTokenGetter, useLogin, useLogout, getGetMeQueryKey, LoginInput } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { isUnauthorizedAuthError } from "./auth-session";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (data: LoginInput) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Signed-out pages that must not redirect to the login screen.
const PUBLIC_PATHS = new Set(["/login", "/accept-invite", "/forgot-password", "/reset-password"]);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem("auth_token"));
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();

  useEffect(() => {
    setAuthTokenGetter(() => localStorage.getItem("auth_token"));
  }, []);

  const { data: user, error: userError, isError: isUserError, isLoading: isUserLoading } = useGetMe({
    query: {
      enabled: !!token,
      queryKey: getGetMeQueryKey(),
      retry: false,
    }
  });

  const loginMutation = useLogin();
  const logoutMutation = useLogout();

  useEffect(() => {
    if (!token || !isUserError || !isUnauthorizedAuthError(userError)) return;

    localStorage.removeItem("auth_token");
    setToken(null);
    queryClient.clear();
    setLocation("/login");
  }, [isUserError, queryClient, setLocation, token, userError]);

  const login = async (data: LoginInput) => {
    const response = await loginMutation.mutateAsync({ data });
    localStorage.setItem("auth_token", response.token);
    setToken(response.token);
    setLocation("/");
  };

  const logout = async () => {
    try {
      if (token) {
        await logoutMutation.mutateAsync();
      }
    } catch (e) {
      // Ignore errors on logout
    } finally {
      localStorage.removeItem("auth_token");
      setToken(null);
      queryClient.clear();
      setLocation("/login");
    }
  };

  useEffect(() => {
    if (!token && !isUserLoading && !PUBLIC_PATHS.has(location)) {
      setLocation("/login");
    }
  }, [token, isUserLoading, location, setLocation]);

  return (
    <AuthContext.Provider value={{ user: user || null, isLoading: isUserLoading || loginMutation.isPending, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
