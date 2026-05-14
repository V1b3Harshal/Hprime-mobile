import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { z } from 'zod';

// --- SCHEMAS ---

const PlaylistItemSchema = z.object({
  playlist_id: z.string().uuid(),
  content_id: z.string(),
  content_type: z.enum(['movie', 'tv']),
  title: z.string().optional(),
  poster_path: z.string().optional(),
});

// --- HOOK ---

export function usePlaylists() {
  const queryClient = useQueryClient();

  // 1. Fetch all playlists for the user
  const playlistsQuery = useQuery({
    queryKey: ['playlists'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_playlists')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  // 2. Fetch items for a specific playlist
  const usePlaylistItems = (playlistId: string) => {
    return useQuery({
      queryKey: ['playlist-items', playlistId],
      queryFn: async () => {
        const { data, error } = await supabase
          .from('user_playlist_items')
          .select('*')
          .eq('playlist_id', playlistId)
          .order('position', { ascending: true });

        if (error) throw error;
        return data;
      },
      enabled: !!playlistId,
    });
  };

  // 3. Add item to playlist (Optimistic)
  const addItemMutation = useMutation({
    mutationFn: async (item: z.infer<typeof PlaylistItemSchema>) => {
      const validated = PlaylistItemSchema.parse(item);
      const { data, error } = await supabase
        .from('user_playlist_items')
        .upsert([validated], { onConflict: 'playlist_id,content_id' })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onMutate: async (newItem) => {
      await queryClient.cancelQueries({ queryKey: ['playlist-items', newItem.playlist_id] });
      const previousItems = queryClient.getQueryData(['playlist-items', newItem.playlist_id]);

      queryClient.setQueryData(['playlist-items', newItem.playlist_id], (old: any) => [
        ...(old || []),
        { ...newItem, id: 'temp-id', added_at: new Date().toISOString() },
      ]);

      return { previousItems };
    },
    onError: (err, newItem, context: any) => {
      queryClient.setQueryData(['playlist-items', newItem.playlist_id], context.previousItems);
    },
    onSettled: (data, err, newItem) => {
      queryClient.invalidateQueries({ queryKey: ['playlist-items', newItem.playlist_id] });
    },
  });

  // 4. Remove item from playlist (Optimistic)
  const removeItemMutation = useMutation({
    mutationFn: async ({ playlistId, contentId }: { playlistId: string; contentId: string }) => {
      const { error } = await supabase
        .from('user_playlist_items')
        .delete()
        .eq('playlist_id', playlistId)
        .eq('content_id', contentId);

      if (error) throw error;
    },
    onMutate: async ({ playlistId, contentId }) => {
      await queryClient.cancelQueries({ queryKey: ['playlist-items', playlistId] });
      const previousItems = queryClient.getQueryData(['playlist-items', playlistId]);

      queryClient.setQueryData(['playlist-items', playlistId], (old: any) =>
        old?.filter((item: any) => item.content_id !== contentId)
      );

      return { previousItems };
    },
    onError: (err, { playlistId }, context: any) => {
      queryClient.setQueryData(['playlist-items', playlistId], context.previousItems);
    },
    onSettled: (data, err, { playlistId }) => {
      queryClient.invalidateQueries({ queryKey: ['playlist-items', playlistId] });
    },
  });

  return {
    playlists: playlistsQuery.data,
    isLoading: playlistsQuery.isLoading,
    error: playlistsQuery.error,
    usePlaylistItems,
    addItem: addItemMutation.mutateAsync,
    removeItem: removeItemMutation.mutateAsync,
    isAdding: addItemMutation.isPending,
    isRemoving: removeItemMutation.isPending,
  };
}
