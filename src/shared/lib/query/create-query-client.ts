import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/lib/api/api-error";

/**
 * Create the shared TanStack Query client.
 *
 * Feature-specific query keys and mutations
 * remain inside their owning features.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,

        gcTime: 5 * 60_000,

        refetchOnWindowFocus: true,

        retry: (failures, error) => {
          if (
            failures >= 1 ||
            !(error instanceof ApiError)
          ) {
            return false;
          }

          if (error.code === "ABORTED") {
            return false;
          }

          return (
            error.status === null ||
            error.status >= 500
          );
        },
      },

      mutations: {
        retry: false,
      },
    },
  });
}