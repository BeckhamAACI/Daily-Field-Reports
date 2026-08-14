'use client';

import { useCallback, useEffect, useState } from 'react';
import RequireAuth from '../RequireAuth';
import { useAuth } from '../AuthProvider';
import { supabase } from '../../lib/supabaseClient';

function fmtWhen(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export default function AdminPage() {
  return (
    <RequireAuth>
      <div className="wrap">
        <AdminGate />
      </div>
    </RequireAuth>
  );
}

function AdminGate() {
  const { isAdmin, loading } = useAuth();
  if (loading) return <div className="loading-line">Loading…</div>;
  if (!isAdmin) {
    return (
      <div className="empty" style={{ marginTop: 30 }}>
        This page is for administrators only.
      </div>
    );
  }
  return <AdminPanel />;
}

function AdminPanel() {
  const { user } = useAuth();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  function showToast(t) {
    setToastMsg(t);
    setTimeout(() => setToastMsg(''), 2600);
  }

  async function authHeader() {
    const { data } = await supabase.auth.getSession();
    return { Authorization: `Bearer ${data?.session?.access_token || ''}` };
  }

  const load = useCallback(async () => {
    setError('');
    try {
      const headers = await authHeader();
      const res = await fetch('/api/admin/users', { headers });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Could not load users.');
      setUsers(body.users);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function setApproved(id, approved) {
    setBusyId(id);
    try {
      const headers = { ...(await authHeader()), 'Content-Type': 'application/json' };
      const res = await fetch(`/api/admin/users/${id}`, { method: 'PATCH', headers, body: JSON.stringify({ approved }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      showToast(approved ? 'User approved' : 'Access revoked');
      await load();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function toggleAdmin(id, is_admin) {
    setBusyId(id);
    try {
      const headers = { ...(await authHeader()), 'Content-Type': 'application/json' };
      const res = await fetch(`/api/admin/users/${id}`, { method: 'PATCH', headers, body: JSON.stringify({ is_admin }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      showToast(is_admin ? 'Made admin' : 'Removed admin');
      await load();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function removeAccount(id, email) {
    if (!confirm(`Permanently delete the account for ${email}? This cannot be undone.`)) return;
    setBusyId(id);
    try {
      const headers = await authHeader();
      const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE', headers });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      showToast('Account deleted');
      await load();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (error) return <div className="loading-line">{error}</div>;
  if (users === null) return <div className="loading-line">Loading users…</div>;

  const pending = users.filter(u => !u.approved);
  const approved = users.filter(u => u.approved);

  return (
    <>
      <div className="detail-head" style={{ marginTop: 20 }}>
        <div className="titles">
          <div className="p">Admin — Team Access</div>
          <div className="n">{users.length} account{users.length === 1 ? '' : 's'} total</div>
        </div>
      </div>

      <div className="dsec">
        <h3>Pending Requests {pending.length > 0 && <span className="flag co" style={{ marginLeft: 8 }}>{pending.length} waiting</span>}</h3>
        {pending.length === 0 ? (
          <div className="content empty-note">No pending requests.</div>
        ) : (
          <table className="dtable">
            <thead><tr><th>Email</th><th>Requested</th><th></th></tr></thead>
            <tbody>
              {pending.map(u => (
                <tr key={u.id}>
                  <td>{u.email}</td>
                  <td>{fmtWhen(u.created_at)}</td>
                  <td style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 12 }} disabled={busyId === u.id} onClick={() => setApproved(u.id, true)}>Approve</button>
                    <button className="clear-btn" disabled={busyId === u.id} onClick={() => removeAccount(u.id, u.email)}>Deny</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="dsec" style={{ marginBottom: 40 }}>
        <h3>Approved Team Members</h3>
        <table className="dtable">
          <thead><tr><th>Email</th><th>Role</th><th>Since</th><th></th></tr></thead>
          <tbody>
            {approved.map(u => (
              <tr key={u.id}>
                <td>{u.email}{u.id === user?.id && <span style={{ color: 'var(--ink-soft)', fontSize: 12 }}> (you)</span>}</td>
                <td>{u.is_admin ? <span className="flag co">Admin</span> : 'Member'}</td>
                <td>{fmtWhen(u.created_at)}</td>
                <td style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {u.is_admin ? (
                    <button className="clear-btn" disabled={busyId === u.id || u.id === user?.id} onClick={() => toggleAdmin(u.id, false)}>Remove Admin</button>
                  ) : (
                    <button className="clear-btn" disabled={busyId === u.id} onClick={() => toggleAdmin(u.id, true)}>Make Admin</button>
                  )}
                  <button className="clear-btn" disabled={busyId === u.id || u.id === user?.id} onClick={() => setApproved(u.id, false)}>Revoke</button>
                  <button className="clear-btn" style={{ borderColor: '#e08b7f', color: 'var(--red)' }} disabled={busyId === u.id || u.id === user?.id} onClick={() => removeAccount(u.id, u.email)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  );
}
