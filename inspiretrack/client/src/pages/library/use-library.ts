import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { library } from '@client/src/api';
import type { LibraryCollection, SetLibraryStarRequest } from '@shared/api.interface';

export function useLibrary(collection: LibraryCollection) {
  const queryClient = useQueryClient();
  const cases = useQuery({
    queryKey: ['library', 'cases', collection],
    queryFn: () => library.getCases(collection),
    staleTime: 60_000,
    refetchInterval: 120_000,
  });
  const session = useQuery({
    queryKey: ['library', 'session'],
    queryFn: library.getSession,
    staleTime: 30_000,
  });
  const star = useMutation({
    mutationFn: (request: SetLibraryStarRequest) => library.setStar(request),
    retry: false,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['library', 'cases'] });
    },
    onError: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['library', 'session'] }),
        queryClient.invalidateQueries({ queryKey: ['library', 'cases'] }),
      ]);
    },
  });

  return { cases, session, star };
}
