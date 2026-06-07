import React from 'react';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryPersister } from '@/cache/queryPersister';
import { queryClient } from '@/lib/queryClient';

const SKIP_PERSIST_PREFIXES = new Set(['inbox', 'chat', 'notifications', 'livestream']);

const canPersistQuery = (query: { queryKey: readonly unknown[]; state: { status: string } }) => {
  const root = String(query.queryKey[0] ?? '');
  return query.state.status === 'success' && !SKIP_PERSIST_PREFIXES.has(root);
};

export function QueryProvider({ children }: { children: React.ReactNode }) {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: queryPersister,
        maxAge: 24 * 60 * 60 * 1000,
        dehydrateOptions: {
          shouldDehydrateQuery: canPersistQuery,
        },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
