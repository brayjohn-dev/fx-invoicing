import { useState } from 'react';
import { supabase } from '../lib/supabase';

function normalizeAuthEmail(identifier: string): string {
  const trimmed = identifier.trim();
  if (!trimmed.includes('@')) {
    return `${trimmed.toLowerCase()}@fxinvoicing.com`;
  }
  return trimmed;
}

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    const authEmail = normalizeAuthEmail(identifier);

    try {
      if (mode === 'login') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password,
        });
        if (signInErr) throw signInErr;
      } else {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: authEmail,
          password,
          options: {
            data: { full_name: fullName.trim() || identifier.trim() },
          },
        });
        if (signUpErr) throw signUpErr;
        if (!data.session) {
          setMessage('Account created! Please check your email to confirm your account, then sign in.');
          setMode('login');
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
          <div className="brand-mark">FX</div>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 800 }}>FX Invoicing</h1>
            <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--text-muted)' }}>
              Quotations, Invoices &amp; Receipt Records
            </p>
          </div>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {mode === 'register' && (
            <div className="form-field">
              <label className="form-label">Full Name</label>
              <input
                className="input"
                placeholder="e.g. Ahmad Faiz"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-field">
            <label className="form-label">Username or Email</label>
            <input
              type="text"
              className="input"
              placeholder="fx_admin or you@company.com"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="input"
              placeholder="••••••••"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '4px' }} disabled={loading}>
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In to Dashboard' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
