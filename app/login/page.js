'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data?.session) router.replace('/reports');
    });
  }, [router]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace('/reports');
      } else {
        const res = await fetch('/api/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'Could not create account.');

        setInfo('Account request sent. An administrator needs to approve you before you can sign in — check back soon.');
        setMode('signin');
        setPassword('');
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="mark">Daily Field Report</div>
        <div className="sub">Job Log — Team Sign-In</div>

        <div className="auth-toggle">
          <button
            className={mode === 'signin' ? 'active' : ''}
            onClick={() => { setMode('signin'); setError(''); setInfo(''); }}
            type="button"
          >
            Sign In
          </button>
          <button
            className={mode === 'signup' ? 'active' : ''}
            onClick={() => { setMode('signup'); setError(''); setInfo(''); }}
            type="button"
          >
            Request Account
          </button>
        </div>

        {error && <div className="auth-error">{error}</div>}
        {info && <div className="auth-error" style={{ background: '#EAF2E9', borderColor: 'var(--green)', color: 'var(--green)' }}>{info}</div>}

        <form onSubmit={submit}>
          <div className="field">
            <label>Work Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="name@yourcompany.com"
              autoComplete="email"
            />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={mode === 'signup' ? 'At least 6 characters' : '••••••••'}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            />
          </div>
          <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign In' : 'Request Account'}
          </button>
        </form>

        <div className="auth-note">
          {mode === 'signup'
            ? "An administrator will need to approve your request before you can access any reports."
            : "This log is shared by your whole team — once you're signed in and approved, you'll see every job's reports."}
        </div>
      </div>
    </div>
  );
}
