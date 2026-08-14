'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from './AuthProvider';

export default function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { loading, user, isAdmin } = useAuth();

  if (pathname === '/login') return null;
  if (loading) return null;

  async function signOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  return (
    <div className="topbar">
      <div className="brand">
        <Link href="/reports" className="mark">Daily Field Report</Link>
        <span className="sub">Job Log</span>
      </div>
      <div className="nav">
        {user && <span className="user-email">{user.email}</span>}
        <Link href="/new-report" className={pathname === '/new-report' ? 'active' : ''}>
          + New Report
        </Link>
        <Link href="/reports" className={pathname === '/reports' ? 'active' : ''}>
          All Reports
        </Link>
        {isAdmin && (
          <Link href="/admin" className={pathname === '/admin' ? 'active' : ''}>
            Admin
          </Link>
        )}
        {user ? (
          <button onClick={signOut}>Sign Out</button>
        ) : (
          <Link href="/login">Sign In</Link>
        )}
      </div>
    </div>
  );
}
