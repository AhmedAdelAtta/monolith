import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, ApiError } from "../services/api";

import type { AuthSession, LoginInput } from "../types/api";

export const AUTH_QUERY_KEY = ["auth", "session"] as const;

export function useAuth() {
  const queryClient = useQueryClient();

  const session = useQuery({
    queryKey: AUTH_QUERY_KEY,

    queryFn: api.auth.me,

    retry: false,

    staleTime: 30_000,

    refetchInterval: 60_000,

    refetchOnWindowFocus: true,
  });

  const login = useMutation({
    mutationFn: (input: LoginInput) => api.auth.login(input),

    onSuccess: (data) => {
      queryClient.setQueryData<AuthSession | null>(AUTH_QUERY_KEY, data);
    },
  });

  const logout = useMutation({
    mutationFn: async () => {
      const currentSession = queryClient.getQueryData<AuthSession | null>(
        AUTH_QUERY_KEY,
      );

      if (!currentSession) {
        return;
      }

      try {
        await api.auth.logout(currentSession.csrfToken);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return;
        }

        throw error;
      }
    },

    onSuccess: () => {
      queryClient.clear();

      queryClient.setQueryData(AUTH_QUERY_KEY, null);
    },
  });

  return {
    session: session.data ?? null,

    administrator: session.data?.administrator ?? null,

    isAuthenticated: Boolean(session.data),

    isLoading: session.isPending,

    isError: session.isError,

    error: session.error,

    refresh: session.refetch,

    login,

    logout,
  };
}
