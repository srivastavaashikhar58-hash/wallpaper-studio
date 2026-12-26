import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  formatSupabaseError,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';

export interface AuthActionResult {
  ok: boolean;
  message?: string;
  needsEmailConfirmation?: boolean;
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setAuthError(formatSupabaseError(error));
        } else {
          setSession(data.session);
          setUser(data.session?.user ?? null);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setAuthError(formatSupabaseError(err));
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!active) return;
        setSession(nextSession);
        setUser(nextSession?.user ?? null);
        setAuthError(null);
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          ok: false,
          message: 'Account service is not configured yet.',
        };
      }
      setAuthError(null);
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        const message = formatSupabaseError(error);
        setAuthError(message);
        return { ok: false, message };
      }
      return { ok: true, message: 'Signed in successfully.' };
    },
    []
  );

  const signUp = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          ok: false,
          message: 'Account service is not configured yet.',
        };
      }
      setAuthError(null);
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });
      if (error) {
        const message = formatSupabaseError(error);
        setAuthError(message);
        return { ok: false, message };
      }
      if (!data.session) {
        return {
          ok: true,
          needsEmailConfirmation: true,
          message:
            'Account created. Check your email inbox to verify your address before signing in.',
        };
      }
      return { ok: true, message: 'Account created and signed in.' };
    },
    []
  );

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase) {
      return { ok: false, message: 'Account service is not configured yet.' };
    }
    setAuthError(null);
    const { error } = await supabase.auth.signOut();
    if (error) {
      const message = formatSupabaseError(error);
      setAuthError(message);
      return { ok: false, message };
    }
    return { ok: true, message: 'Signed out.' };
  }, []);

  const deleteAccount = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase || !user) {
      return { ok: false, message: 'Not signed in.' };
    }
    setAuthError(null);
    const { error } = await supabase.rpc('delete_my_account');
    if (error) {
      const message = formatSupabaseError(error);
      setAuthError(message);
      return { ok: false, message };
    }
    await supabase.auth.signOut();
    return { ok: true, message: 'Account and saved cloud favorites deleted.' };
  }, [user]);

  const clearError = useCallback(() => setAuthError(null), []);

  return {
    isConfigured: isSupabaseConfigured,
    session,
    user,
    loading,
    authError,
    signIn,
    signUp,
    signOut,
    deleteAccount,
    clearError,
  };
}
