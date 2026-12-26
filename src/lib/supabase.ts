import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null =
  isSupabaseConfigured && supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;

/**
 * Translates common Supabase / network / free-tier limit errors into clear
 * user-facing messages without exposing secrets or suggesting automatic upgrades.
 */
export function formatSupabaseError(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : 'Account service encountered an unexpected error.';

  const lower = raw.toLowerCase();
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Unable to reach the account service right now. The free Supabase project may be offline or paused after inactivity.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('429')) {
    return 'Free-tier rate limit reached. Requests have been paused — please try again later. No paid usage is enabled.';
  }
  if (lower.includes('quota') || lower.includes('storage limit') || lower.includes('over_email_send_rate_limit')) {
    return 'Free-tier quota reached for this service. Action paused under the $0 budget policy.';
  }
  return raw;
}
