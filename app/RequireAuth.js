'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from './AuthProvider';

export default function RequireAuth({ children }) {
  const router = useRouter();
  const { loading, session, isApproved, profile } = useAuth();

  useEffect(() => {
    if (!loading && session === null) {
      router.replace('/login');
    }
  }, [loading, session, router]);

  if (loading || session === undefined) {
    return <div className="wrap"><div className="loading-line">Checking sign-in…</div></div>;
  }
  if (session === null) {
    return <div className="wrap"><div className="loading-line">Redirecting to sign in…</div></div>;
  }
  if (!isApproved) {
    return (
      <div className="wrap">
        <div className="sec" style={{ marginTop: 40 }}>
          <div className="sec-body" style={{ textAlign: 'center', padding: '40px 24px' }}>
            <h2 style={{
              fontFamily: "'Oswald',sans-serif", textTransform: 'uppercase',
              color: 'var(--navy)', marginBottom: 10,
            }}>
              Waiting on Approval
            </h2>
            <p style={{ color: 'var(--ink-soft)', maxWidth: 440, margin: '0 auto', lineHeight: 1.6 }}>
              Your account ({profile?.email}) has been created but hasn't been approved yet.
              An administrator needs to accept your request before you can see or submit reports.
              Check back shortly, or reach out to whoever manages this app.
            </p>
          </div>
        </div>
      </div>
    );
  }
  return children;
}
