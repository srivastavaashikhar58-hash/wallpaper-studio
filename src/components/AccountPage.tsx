import { useState } from 'react';
import { AlertCircle, Lock, ShieldCheck, User } from 'lucide-react';

export function AccountPage() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <h1 className="section-title">Account</h1>
          <p className="section-subtitle">
            Sign in, sync favorites across devices, and manage generation history.
          </p>
        </div>
        <span className="section-meta">Phase 4 · Auth Not Connected</span>
      </div>

      <div className="v2-split">
        <section className="v2-panel" aria-label="Account sign in">
          <div className="auth-tabs" role="tablist" aria-label="Account actions">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              className={`auth-tab ${mode === 'signin' ? 'is-active' : ''}`}
              onClick={() => setMode('signin')}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`auth-tab ${mode === 'signup' ? 'is-active' : ''}`}
              onClick={() => setMode('signup')}
            >
              Create account
            </button>
          </div>

          <form
            className="form-stack"
            onSubmit={(event) => event.preventDefault()}
          >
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
                placeholder="••••••••••••"
                autoComplete={
                  mode === 'signin' ? 'current-password' : 'new-password'
                }
              />
            </div>

            <div className="notice-box" role="status">
              <AlertCircle
                size={16}
                strokeWidth={1.8}
                style={{ flexShrink: 0, marginTop: '2px' }}
                aria-hidden="true"
              />
              <span>
                <strong>Supabase Free auth not connected yet.</strong> Sign-in is
                never simulated locally. Public browsing remains open to
                everyone — once you create a free Supabase project (no credit
                card), Phase 4 will enable real accounts, cloud-synced
                favorites, and account deletion with strict free-tier limits.
              </span>
            </div>

            <button type="submit" className="btn-primary" disabled>
              <Lock size={14} strokeWidth={1.9} aria-hidden="true" />
              <span>
                {mode === 'signin'
                  ? 'Sign in (Auth Unavailable)'
                  : 'Create Account (Auth Unavailable)'}
              </span>
            </button>
          </form>
        </section>

        <aside className="v2-panel" aria-label="Planned account capabilities">
          <div className="panel-label">
            <span>Included in Phase 4</span>
            <span>Managed Auth</span>
          </div>

          <div className="form-stack">
            <div className="notice-box">
              <User size={15} strokeWidth={1.8} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
              <span>
                <strong>Profile &amp; cross-device sync:</strong> Keep favorites
                and generation history tied to your account across phone,
                tablet, and desktop.
              </span>
            </div>

            <div className="notice-box">
              <ShieldCheck size={15} strokeWidth={1.8} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
              <span>
                <strong>Privacy &amp; deletion:</strong> Only essential email,
                saved items, and user-initiated generation records will be
                stored, with self-serve account deletion.
              </span>
            </div>

            <p className="section-subtitle" style={{ fontSize: '0.857rem' }}>
              Currently browsing anonymously with favorites persisted strictly
              in your browser&apos;s <code>localStorage</code>.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
