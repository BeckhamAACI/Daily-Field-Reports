'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import RequireAuth from '../RequireAuth';
import { supabase } from '../../lib/supabaseClient';

function fmtDate(d) {
  if (!d) return '';
  const dt = new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
}

export default function ReportsPage() {
  return (
    <RequireAuth>
      <div className="wrap">
        <ReportsList />
      </div>
    </RequireAuth>
  );
}

function ReportsList() {
  const [rows, setRows] = useState(null); // null = loading
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [projNum, setProjNum] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const load = useCallback(async () => {
    setError('');
    let query = supabase
      .from('reports')
      .select('id, project_number, project_name, report_date, preparer, foreman, incident_flag, co_flag, search_blob, created_at')
      .order('report_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(500);

    if (projNum.trim()) query = query.ilike('project_number', `%${projNum.trim()}%`);
    if (from) query = query.gte('report_date', from);
    if (to) query = query.lte('report_date', to);
    if (keyword.trim()) {
      const k = `%${keyword.trim()}%`;
      query = query.or(`search_blob.ilike.${k},project_name.ilike.${k}`);
    }

    const { data, error } = await query;
    if (error) {
      setError('Could not load reports. ' + error.message);
      setRows([]);
    } else {
      setRows(data);
    }
  }, [keyword, projNum, from, to]);

  useEffect(() => {
    const t = setTimeout(load, 250); // small debounce while typing
    return () => clearTimeout(t);
  }, [load]);

  return (
    <>
      <div className="filters">
        <div className="field">
          <label>Search (any field)</label>
          <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="crew, sub, note text..." />
        </div>
        <div className="field">
          <label>Project #</label>
          <input value={projNum} onChange={e => setProjNum(e.target.value)} />
        </div>
        <div className="field">
          <label>From Date</label>
          <input type="date" value={from} onChange={e => setFrom(e.target.value)} />
        </div>
        <div className="field">
          <label>To Date</label>
          <input type="date" value={to} onChange={e => setTo(e.target.value)} />
        </div>
        <button className="clear-btn" onClick={() => { setKeyword(''); setProjNum(''); setFrom(''); setTo(''); }}>
          Clear Filters
        </button>
      </div>

      {rows === null && !error && <div className="loading-line">Loading reports…</div>}
      {error && <div className="loading-line">{error}</div>}

      {rows && rows.length === 0 && !error && (
        <div className="empty">No reports match. Submit a report from "+ New Report", or adjust your filters.</div>
      )}

      {rows && rows.length > 0 && (
        <div className="stub-list">
          {rows.map(r => (
            <Link href={`/reports/${r.id}`} className="stub" key={r.id}>
              <div className="stub-inner">
                <span className="stub-num">{r.project_number || '—'}</span>
                <div className="stub-main">
                  <div className="pname">{r.project_name || 'Untitled Project'}</div>
                  <div className="meta">Prep: {r.preparer || '—'} &nbsp;·&nbsp; Foreman: {r.foreman || '—'}</div>
                </div>
                <div className="stub-flags">
                  {r.incident_flag && <span className="flag incident">Incident</span>}
                  {r.co_flag && <span className="flag co">Change Order</span>}
                </div>
                <div className="stub-date">{fmtDate(r.report_date)}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
