import { QueryClient } from '@tanstack/react-query';

import { isRetryable } from '@/lib/errors';

const MAX_QUERY_RETRIES = 2;

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Only retry transient failures; permission/validation errors will not fix themselves.
        retry: (failureCount, error) => failureCount < MAX_QUERY_RETRIES && isRetryable(error),
      },
      mutations: {
        // Never auto-retry writes: a retried payment could be recorded twice.
        retry: false,
      },
    },
  });
}
