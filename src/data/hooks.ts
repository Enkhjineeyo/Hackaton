import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Row, TableName } from '@/lib/types';
import { api, type PublicTable } from './index';

/** Kiosk data. Refreshes every minute so admin changes appear without reload. */
export function usePublic<T extends PublicTable>(table: T) {
  return useQuery({
    queryKey: ['public', table],
    queryFn: () => api.listPublic(table),
    refetchInterval: 60_000,
    staleTime: 15_000,
    retry: 2,
  });
}

export function useAdminList<T extends TableName>(table: T) {
  return useQuery({ queryKey: ['admin', table], queryFn: () => api.list(table) });
}

export function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries();
}

export function useUpsert<T extends TableName>(table: T) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (row: Partial<Row<T>>) => api.upsert(table, row),
    onSuccess: invalidate,
  });
}

export function useRemove(table: TableName) {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (id: string) => api.remove(table, id), onSuccess: invalidate });
}
