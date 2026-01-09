import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading, isSuccess, isFetched } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  return {
    user,
    isLoading,
    // True when we have successfully fetched AND have a valid user
    isAuthenticated: isSuccess && !!user,
    // Indicates the auth check has completed (regardless of result)
    authCheckComplete: isFetched,
  };
}
