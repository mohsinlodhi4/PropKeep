import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';

import { EmptyState, ErrorState, LoadingState } from '@/components/states';

type QueryStateViewProps<T> = {
  query: Pick<UseQueryResult<T>, 'data' | 'error' | 'isPending' | 'isError' | 'refetch'>;
  /** Return true when the loaded data should show the empty state. */
  isEmpty?: (data: T) => boolean;
  empty?: { title: string; message?: string; icon?: string; action?: { label: string; onPress: () => void } };
  loadingMessage?: string;
  errorTitle?: string;
  children: (data: T) => ReactNode;
};

/** Renders the loading / error / empty / success states of a TanStack query consistently. */
export function QueryStateView<T>({
  query,
  isEmpty,
  empty,
  loadingMessage,
  errorTitle,
  children,
}: QueryStateViewProps<T>) {
  if (query.isPending) return <LoadingState message={loadingMessage} />;
  if (query.isError) {
    return <ErrorState error={query.error} title={errorTitle} onRetry={() => void query.refetch()} />;
  }
  const data = query.data as T;
  if (isEmpty?.(data)) {
    return <EmptyState title={empty?.title ?? 'Nothing here yet'} message={empty?.message} icon={empty?.icon} action={empty?.action} />;
  }
  return <>{children(data)}</>;
}
