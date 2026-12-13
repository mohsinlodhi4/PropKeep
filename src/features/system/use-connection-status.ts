import { useQuery } from '@tanstack/react-query';

import { checkSupabaseConnection } from '@/features/system/connection-service';

export const connectionStatusKey = ['system', 'connection'] as const;

export function useConnectionStatus() {
  return useQuery({
    queryKey: connectionStatusKey,
    queryFn: () => checkSupabaseConnection(),
    staleTime: 60_000,
  });
}
