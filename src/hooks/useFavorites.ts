import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { formatSupabaseError, supabase } from '../lib/supabase';

const STORAGE_KEY = 'wallpaper-studio:favorites:v1';

function readStoredFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

function writeStoredFavorites(ids: string[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore privacy-mode or quota errors gracefully
  }
}

export function useFavorites(user: User | null) {
  const [localIds, setLocalIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    return readStoredFavorites();
  });
  const [cloudIds, setCloudIds] = useState<string[]>([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncDismissedForUser, setSyncDismissedForUser] = useState<string | null>(
    null
  );

  // Persist local favorites whenever signed out or updated locally
  useEffect(() => {
    writeStoredFavorites(localIds);
  }, [localIds]);

  // Multi-tab sync for local favorites
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setLocalIds(readStoredFavorites());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Load cloud favorites from Supabase Free when signed in
  useEffect(() => {
    if (!user || !supabase) {
      setCloudIds([]);
      setCloudLoading(false);
      setSyncError(null);
      return;
    }

    let active = true;
    setCloudLoading(true);
    setSyncError(null);

    Promise.resolve(
      supabase
        .from('favorites')
        .select('wallpaper_id, created_at')
        .order('created_at', { ascending: false })
    )
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setSyncError(formatSupabaseError(error));
        } else {
          setCloudIds((data ?? []).map((row) => String(row.wallpaper_id)));
        }
        setCloudLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setSyncError(formatSupabaseError(err));
        setCloudLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const activeIds = user && supabase ? cloudIds : localIds;

  // Detect local favorites not yet saved to the signed-in user's cloud account
  const pendingLocalIds = useMemo(() => {
    if (!user || !supabase || cloudLoading) return [];
    if (syncDismissedForUser === user.id) return [];
    const cloudSet = new Set(cloudIds);
    return localIds.filter((id) => !cloudSet.has(id));
  }, [user, cloudIds, localIds, cloudLoading, syncDismissedForUser]);

  const isFavorite = useCallback(
    (id: string) => activeIds.includes(id),
    [activeIds]
  );

  const toggleFavorite = useCallback(
    (id: string): boolean => {
      if (user && supabase) {
        const alreadySaved = cloudIds.includes(id);
        setSyncError(null);

        if (alreadySaved) {
          setCloudIds((prev) => prev.filter((item) => item !== id));
          supabase
            .from('favorites')
            .delete()
            .eq('user_id', user.id)
            .eq('wallpaper_id', id)
            .then(({ error }) => {
              if (error) {
                setSyncError(formatSupabaseError(error));
                // Roll back optimistic remove on failure
                setCloudIds((prev) => (prev.includes(id) ? prev : [id, ...prev]));
              }
            });
          return false;
        } else {
          setCloudIds((prev) => (prev.includes(id) ? prev : [id, ...prev]));
          supabase
            .from('favorites')
            .upsert(
              { user_id: user.id, wallpaper_id: id },
              { onConflict: 'user_id,wallpaper_id' }
            )
            .then(({ error }) => {
              if (error) {
                setSyncError(formatSupabaseError(error));
                setCloudIds((prev) => prev.filter((item) => item !== id));
              }
            });
          return true;
        }
      }

      let added = false;
      setLocalIds((prev) => {
        if (prev.includes(id)) {
          added = false;
          return prev.filter((item) => item !== id);
        }
        added = true;
        return [id, ...prev];
      });
      return added;
    },
    [user, cloudIds]
  );

  const clearFavorites = useCallback(() => {
    if (user && supabase) {
      const previous = cloudIds;
      setCloudIds([]);
      setSyncError(null);
      supabase
        .from('favorites')
        .delete()
        .eq('user_id', user.id)
        .then(({ error }) => {
          if (error) {
            setSyncError(formatSupabaseError(error));
            setCloudIds(previous);
          }
        });
      return;
    }
    setLocalIds([]);
  }, [user, cloudIds]);

  const syncLocalFavoritesToCloud = useCallback(async (): Promise<{
    ok: boolean;
    syncedCount: number;
    message?: string;
  }> => {
    if (!user || !supabase) {
      return { ok: false, syncedCount: 0, message: 'Sign in required to sync favorites.' };
    }
    if (pendingLocalIds.length === 0) {
      return { ok: true, syncedCount: 0, message: 'All local favorites are already synced.' };
    }

    setSyncing(true);
    setSyncError(null);
    try {
      const rows = pendingLocalIds.map((wallpaperId) => ({
        user_id: user.id,
        wallpaper_id: wallpaperId,
      }));
      const { error } = await supabase
        .from('favorites')
        .upsert(rows, { onConflict: 'user_id,wallpaper_id' });

      if (error) {
        const message = formatSupabaseError(error);
        setSyncError(message);
        return { ok: false, syncedCount: 0, message };
      }

      setCloudIds((prev) => {
        const merged = new Set([...pendingLocalIds, ...prev]);
        return Array.from(merged);
      });
      return {
        ok: true,
        syncedCount: pendingLocalIds.length,
        message: `Synced ${pendingLocalIds.length} local ${
          pendingLocalIds.length === 1 ? 'favorite' : 'favorites'
        } to your account.`,
      };
    } catch (err) {
      const message = formatSupabaseError(err);
      setSyncError(message);
      return { ok: false, syncedCount: 0, message };
    } finally {
      setSyncing(false);
    }
  }, [user, pendingLocalIds]);

  const dismissLocalSync = useCallback(() => {
    if (user) setSyncDismissedForUser(user.id);
  }, [user]);

  return {
    favoriteIds: activeIds,
    favoriteCount: activeIds.length,
    isCloudMode: Boolean(user && supabase),
    cloudLoading,
    syncing,
    syncError,
    pendingLocalCount: pendingLocalIds.length,
    isFavorite,
    toggleFavorite,
    clearFavorites,
    syncLocalFavoritesToCloud,
    dismissLocalSync,
  };
}
