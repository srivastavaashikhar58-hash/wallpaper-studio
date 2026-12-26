import { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AlertCircle,
  Check,
  Cloud,
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import type { AuthActionResult } from '../hooks/useAuth';

interface AccountPageProps {
  isConfigured: boolean;
  user: User | null;
  loading: boolean;
  authError: string | null;
  favoriteCount: number;
  pendingLocalCount: number;
  syncing: boolean;
  syncError: string | null;
  onSignIn: (email: string, password: string) => Promise<AuthActionResult>;
  onSignUp: (email: string, password: string) => Promise<AuthActionResult>;
  onSignOut: () => Promise<AuthActionResult>;
  onDeleteAccount: () => Promise<AuthActionResult>;
  onSyncLocalFavorites: () => Promise<{ ok: boolean; syncedCount: number; message?: string }>;
  onClearError: () => void;
  onNotify: (text: string, tone?: 'default' | 'error') => void;
}

export function AccountPage({
  isConfigured,
  user,
  loading,
  authError,
  favoriteCount,
  pendingLocalCount,
  syncing,
  syncError,
  onSignIn,
  onSignUp,
  onSignOut,
  onDeleteAccount,
  onSyncLocalFavorites,
  onClearError,
  onNotify,
}: AccountPageProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isConfigured || submitting) return;
    if (!email.trim() || password.length < 6) {
      onNotify('Enter a valid email and a password of at least 6 characters.', 'error');
      return;
    }

    setSubmitting(true);
    setStatusMessage(null);
    onClearError();
    try {
      const result =
        mode === 'signin'
          ? await onSignIn(email, password)
          : await onSignUp(email, password);

      if (result.ok) {
        if (result.needsEmailConfirmation) {
          setStatusMessage(result.message ?? 'Check your email to confirm your account.');
        } else {
          setEmail('');
          setPassword('');
          onNotify(result.message ?? 'Done.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    const res = await onSignOut();
    if (res.ok) onNotify('Signed out.');
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      const res = await onDeleteAccount();
      if (res.ok) {
        setConfirmDelete(false);
        onNotify(res.message ?? 'Account deleted.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSync = async () => {
    const res = await onSyncLocalFavorites();
    if (res.message) onNotify(res.message, res.ok ? 'default' : 'error');
  };

  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <h1 className="section-title">Account</h1>
          <p className="section-subtitle">
            Optional Supabase Free account for cloud-synced favorites and future
            custom wallpaper history.
          </p>
        </div>
        <span className="section-meta">
          {!isConfigured
            ? 'Service Not Connected'
            : loading
              ? 'Checking session...'
              : user
                ? 'Signed In'
                : 'Supabase Free Connected'}
        </span>
      </div>

      {/* Signed-in Profile View */}
      {isConfigured && user ? (
        <div className="v2-split">
          <section className="v2-panel form-stack" aria-label="User profile">
            <div className="panel-label">
              <span>Profile</span>
              <span>Supabase Free</span>
            </div>

            <div className="specs-grid">
              <div className="spec-box">
                <span className="spec-label">Email</span>
                <span className="spec-value" style={{ fontFamily: 'var(--font-sans)' }}>
                  {user.email}
                </span>
              </div>
              <div className="spec-box">
                <span className="spec-label">Cloud Favorites</span>
                <span className="spec-value">{favoriteCount}</span>
              </div>
            </div>

            {pendingLocalCount > 0 && (
              <div className="notice-box" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '10px', flex: '1 1 220px' }}>
                  <Cloud size={16} strokeWidth={1.8} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                  <span>
                    <strong>
                      {pendingLocalCount} local{' '}
                      {pendingLocalCount === 1 ? 'favorite' : 'favorites'} found
                      on this device.
                    </strong>{' '}
                    Copy them into your cloud account without losing your local
                    copy.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ flex: '0 0 auto', height: '36px', padding: '0 14px' }}
                  onClick={handleSync}
                  disabled={syncing}
                >
                  {syncing ? (
                    <Loader2 size={14} className="spin-icon" aria-hidden="true" />
                  ) : (
                    <Cloud size={14} aria-hidden="true" />
                  )}
                  <span>{syncing ? 'Syncing...' : 'Sync to Account'}</span>
                </button>
              </div>
            )}

            {(syncError || authError) && (
              <div className="modal-error-banner" role="alert">
                <AlertCircle size={15} strokeWidth={1.9} aria-hidden="true" />
                <span>{syncError ?? authError}</span>
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={handleSignOut}
              >
                <LogOut size={15} strokeWidth={1.8} aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </section>

          <aside className="v2-panel form-stack" aria-label="Account management">
            <div className="panel-label">
              <span>Privacy &amp; Deletion</span>
              <span>Self-Serve</span>
            </div>

            <p className="section-subtitle" style={{ fontSize: '0.857rem' }}>
              Wallpaper Studio stores only your email address and saved
              wallpaper IDs. Deleting your account permanently removes your
              authentication record and all cloud-synced favorites.
            </p>

            {confirmDelete ? (
              <div className="form-stack">
                <div className="notice-box" role="alert">
                  <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                  <span>
                    <strong>Confirm permanent deletion.</strong> This cannot be
                    undone. Local favorites on this device remain untouched.
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ flex: '0 0 auto', height: '38px' }}
                    onClick={handleDelete}
                    disabled={submitting}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>{submitting ? 'Deleting...' : 'Delete Permanently'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ height: '38px' }}
                    onClick={() => setConfirmDelete(false)}
                    disabled={submitting}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                style={{ alignSelf: 'flex-start', height: '38px' }}
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
                <span>Delete account</span>
              </button>
            )}
          </aside>
        </div>
      ) : (
        /* Signed-Out or Unconfigured View */
        <div className="v2-split">
          <section className="v2-panel" aria-label="Account sign in">
            <div className="auth-tabs" role="tablist" aria-label="Account actions">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                className={`auth-tab ${mode === 'signin' ? 'is-active' : ''}`}
                onClick={() => {
                  setMode('signin');
                  setStatusMessage(null);
                  onClearError();
                }}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={`auth-tab ${mode === 'signup' ? 'is-active' : ''}`}
                onClick={() => {
                  setMode('signup');
                  setStatusMessage(null);
                  onClearError();
                }}
              >
                Create account
              </button>
            </div>

            <form className="form-stack" onSubmit={handleSubmit}>
              <div className="field-group">
                <label htmlFor="auth-email" className="field-label">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  className="field-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  disabled={!isConfigured || submitting}
                />
              </div>

              <div className="field-group">
                <label htmlFor="auth-password" className="field-label">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  className="field-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  autoComplete={
                    mode === 'signin' ? 'current-password' : 'new-password'
                  }
                  disabled={!isConfigured || submitting}
                />
              </div>

              {!isConfigured && (
                <div className="notice-box" role="status">
                  <AlertCircle
                    size={16}
                    strokeWidth={1.8}
                    style={{ flexShrink: 0, marginTop: '2px' }}
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Account service unavailable — Supabase Free is not configured yet.</strong>{' '}
                    Sign-in is never simulated locally. Public browsing and
                    local favorites remain fully available. Follow{' '}
                    <code>SUPABASE_SETUP.md</code> to connect your free Supabase
                    project (`$0/mo`, no credit card).
                  </span>
                </div>
              )}

              {authError && (
                <div className="modal-error-banner" role="alert">
                  <AlertCircle size={15} strokeWidth={1.9} aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}

              {statusMessage && (
                <div className="notice-box" role="status">
                  <Check size={15} strokeWidth={2} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                  <span>{statusMessage}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn-primary"
                disabled={!isConfigured || submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={14} className="spin-icon" aria-hidden="true" />
                    <span>Please wait...</span>
                  </>
                ) : !isConfigured ? (
                  <>
                    <Lock size={14} strokeWidth={1.9} aria-hidden="true" />
                    <span>
                      {mode === 'signin'
                        ? 'Sign in (Configure Supabase Free)'
                        : 'Create Account (Configure Supabase Free)'}
                    </span>
                  </>
                ) : (
                  <span>
                    {mode === 'signin' ? 'Sign in' : 'Create free account'}
                  </span>
                )}
              </button>
            </form>
          </section>

          <aside className="v2-panel" aria-label="Free-tier setup summary">
            <div className="panel-label">
              <span>Supabase Free ($0/mo)</span>
              <span>No Card Required</span>
            </div>

            <div className="form-stack">
              <div className="notice-box">
                <UserIcon size={15} strokeWidth={1.8} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                <span>
                  <strong>Public browsing preserved:</strong> Everyone can
                  discover, filter, preview, download, and save local favorites
                  without signing in.
                </span>
              </div>

              <div className="notice-box">
                <Cloud size={15} strokeWidth={1.8} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                <span>
                  <strong>Local → Cloud sync:</strong> After signing in, any
                  favorites already saved on this device are detected and can be
                  synced in one click.
                </span>
              </div>

              <div className="notice-box">
                <ShieldCheck size={15} strokeWidth={1.8} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                <span>
                  <strong>Strict limits:</strong> `50,000` MAUs, `500 MB` DB,
                  strict Row-Level Security, and self-serve account deletion.
                  Inactive free projects pause after 7 days (never auto-billed).
                </span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
