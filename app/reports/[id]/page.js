'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import RequireAuth from '../../RequireAuth';
import { useAuth } from '../../AuthProvider';
import { supabase } from '../../../lib/supabaseClient';

function fmtDate(d) {
  if (!d) return '';
  const dt = new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
}

function ContentBlock({ text }) {
  if (!text) return <div className="content empty-note">Nothing noted.</div>;
  return <div className="content">{text}</div>;
}

export default function ReportDetailPage() {
  return (
    <RequireAuth>
      <div className="wrap">
        <Link href="/reports" className="back-link">&larr; Back to All Reports</Link>
        <ReportDetail />
      </div>
    </RequireAuth>
  );
}

function ReportDetail() {
  const { id } = useParams();
  const router = useRouter();
  const { isAdmin } = useAuth();
  const [r, setR] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from('reports').select('*').eq('id', id).single();
      if (error) setError('Report not found.');
      else setR(data);
    })();
  }, [id]);

  async function handleDelete() {
    if (!confirm('Delete this daily report? This cannot be undone.')) return;
    setBusy(true);
    const { error } = await supabase.from('reports').delete().eq('id', id);
    setBusy(false);
    if (error) {
      alert('Could not delete this report: ' + error.message);
    } else {
      router.push('/reports');
    }
  }

  async function handlePdf() {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ unit: 'pt', format: 'letter' });
    const pageW = doc.internal.pageSize.getWidth();
    const margin = 48;
    let y = 0;
    const navy = [28, 43, 54], yellow = [242, 183, 5], steel = [74, 108, 130], soft = [91, 107, 117], line = [201, 192, 168];

    function header() {
      doc.setFillColor(...navy); doc.rect(0, 0, pageW, 72, 'F');
      doc.setFillColor(...yellow); doc.rect(0, 72, pageW, 4, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
      doc.text('DAILY FIELD REPORT', margin, 30);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
      doc.setTextColor(...yellow);
      doc.text(`PROJECT #${r.project_number || '—'}  |  ${r.project_name || ''}`, margin, 48);
      doc.setTextColor(220, 225, 228);
      doc.text(`${fmtDate(r.report_date)}`, margin, 62);
      y = 96;
    }
    function ensureSpace(h) {
      if (y + h > doc.internal.pageSize.getHeight() - 50) { doc.addPage(); y = 40; }
    }
    function sectionTitle(t) {
      ensureSpace(26);
      doc.setDrawColor(...line); doc.setLineWidth(0.75);
      doc.line(margin, y, pageW - margin, y);
      y += 14;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...steel);
      doc.text(t.toUpperCase(), margin, y);
      y += 14;
    }
    function body(text, opts = {}) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(30, 36, 40);
      const t = text && text.trim() ? text : (opts.emptyText || 'Nothing noted.');
      const lines = doc.splitTextToSize(t, pageW - margin * 2);
      ensureSpace(lines.length * 13 + 6);
      doc.text(lines, margin, y);
      y += lines.length * 13 + 10;
    }
    function tableSimple(headers, rows, colWidths) {
      ensureSpace(20);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...soft);
      let x = margin;
      headers.forEach((h, i) => { doc.text(h.toUpperCase(), x, y); x += colWidths[i]; });
      y += 6;
      doc.setDrawColor(...line); doc.line(margin, y, pageW - margin, y);
      y += 10;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(30, 36, 40);
      if (rows.length === 0) {
        doc.setTextColor(...soft); doc.text('None logged.', margin, y); y += 16;
      } else {
        rows.forEach(row => {
          ensureSpace(16);
          let x2 = margin;
          row.forEach((cell, i) => {
            const lines = doc.splitTextToSize(String(cell || '—'), colWidths[i] - 6);
            doc.text(lines, x2, y);
            x2 += colWidths[i];
          });
          y += 15;
        });
      }
      y += 6;
    }

    header();
    sectionTitle('Job Info');
    body(`Preparer: ${r.preparer || '—'}     Foreman: ${r.foreman || '—'}`);

    sectionTitle('Weather & Site Conditions');
    body(`${r.weather_condition || '—'}${r.weather_temp ? ('  ·  ' + r.weather_temp + '°F') : ''}${r.site_condition ? ('  ·  Ground: ' + r.site_condition) : ''}`);
    if (r.weather_notes) body(r.weather_notes);

    sectionTitle('Crews & Summary of Work');
    tableSimple(['Crew', 'Workers', 'Hours', 'Work Performed'],
      (r.crews || []).map(c => [c.name, c.workers, c.hours, c.work]),
      [130, 55, 55, pageW - margin * 2 - 240]);

    sectionTitle('Extra Work Performed' + (r.co_flag ? '  (Change Order Needed)' : ''));
    body(r.extra_work);

    sectionTitle('Subcontractors Onsite');
    tableSimple(['Subcontractor', 'Scope', '# Onsite'],
      (r.subs || []).map(s => [s.name, s.scope, s.count]),
      [150, pageW - margin * 2 - 150 - 70, 70]);

    sectionTitle('Safety' + (r.incident_flag ? '  (Incident Reported)' : ''));
    body(r.toolbox_topic ? ('Toolbox talk: ' + r.toolbox_topic) : 'No toolbox talk logged.');
    if (r.safety_notes) body(r.safety_notes);
    if (r.incident_flag && r.incident_details) body('Incident details: ' + r.incident_details);

    sectionTitle('Look Ahead – Plan for Tomorrow');
    body(r.look_ahead);

    sectionTitle('Miscellaneous Notes');
    body(r.misc);

    const fname = `DFR_${(r.project_number || 'proj').replace(/\s+/g, '')}_${r.report_date}.pdf`;
    doc.save(fname);
  }

  if (error) return <div className="loading-line">{error}</div>;
  if (!r) return <div className="loading-line">Loading report…</div>;

  return (
    <>
      <div className="detail-head">
        <div className="titles">
          <div className="p">{r.project_name || 'Untitled Project'}</div>
          <div className="n">PROJECT #{r.project_number || '—'} &nbsp;|&nbsp; {fmtDate(r.report_date)}</div>
        </div>
        <div className="detail-actions">
          <Link href={`/reports/${r.id}/edit`} className="btn btn-ghost" style={{ textDecoration: 'none', display: 'inline-block' }}>Edit Report</Link>
          <button className="btn btn-ghost" onClick={handlePdf}>Download PDF</button>
        </div>
      </div>

      <div className="dsec">
        <h3>Job Info</h3>
        <div className="content">Preparer: {r.preparer || '—'} &nbsp;·&nbsp; Foreman: {r.foreman || '—'}</div>
        {r.created_by_email && <div className="content" style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginTop: 4 }}>Submitted by {r.created_by_email}</div>}
      </div>

      <div className="dsec">
        <h3>Weather &amp; Site Conditions</h3>
        <div className="content">
          {r.weather_condition || '—'}{r.weather_temp ? ` · ${r.weather_temp}°F` : ''}{r.site_condition ? ` · Ground: ${r.site_condition}` : ''}
        </div>
        <ContentBlock text={r.weather_notes} />
      </div>

      <div className="dsec">
        <h3>Crews &amp; Summary of Work</h3>
        <table className="dtable">
          <thead><tr><th>Crew</th><th># Workers</th><th>Hours</th><th>Work Performed</th></tr></thead>
          <tbody>
            {(r.crews || []).length ? r.crews.map((c, i) => (
              <tr key={i}><td>{c.name}</td><td>{c.workers}</td><td>{c.hours}</td><td>{c.work}</td></tr>
            )) : <tr><td colSpan={4} style={{ color: 'var(--ink-soft)', fontStyle: 'italic' }}>No crews logged.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="dsec">
        <h3>Extra Work Performed {r.co_flag && <span className="flag co" style={{ marginLeft: 8 }}>Change Order Needed</span>}</h3>
        <ContentBlock text={r.extra_work} />
      </div>

      <div className="dsec">
        <h3>Subcontractors Onsite</h3>
        <table className="dtable">
          <thead><tr><th>Subcontractor</th><th>Scope</th><th># Onsite</th></tr></thead>
          <tbody>
            {(r.subs || []).length ? r.subs.map((s, i) => (
              <tr key={i}><td>{s.name}</td><td>{s.scope}</td><td>{s.count}</td></tr>
            )) : <tr><td colSpan={3} style={{ color: 'var(--ink-soft)', fontStyle: 'italic' }}>None onsite.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="dsec">
        <h3>Safety {r.incident_flag && <span className="flag incident" style={{ marginLeft: 8 }}>Incident Reported</span>}</h3>
        <div className="content">{r.toolbox_topic ? `Toolbox talk: ${r.toolbox_topic}` : 'No toolbox talk logged.'}</div>
        <ContentBlock text={r.safety_notes} />
        {r.incident_flag && (
          <div style={{ marginTop: 10 }}>
            <strong style={{ fontFamily: "'Oswald',sans-serif", fontSize: 12, color: 'var(--red)', textTransform: 'uppercase' }}>Incident Details</strong>
            <ContentBlock text={r.incident_details} />
          </div>
        )}
      </div>

      <div className="dsec"><h3>Look Ahead &ndash; Plan for Tomorrow</h3><ContentBlock text={r.look_ahead} /></div>
      <div className="dsec"><h3>Miscellaneous Notes</h3><ContentBlock text={r.misc} /></div>

      {isAdmin && (
        <details style={{ marginTop: 30, marginBottom: 40 }}>
          <summary style={{
            cursor: 'pointer', fontFamily: "'IBM Plex Mono',monospace", fontSize: 11.5,
            color: 'var(--ink-soft)', userSelect: 'none',
          }}>
            Admin options
          </summary>
          <div style={{ marginTop: 10 }}>
            <button
              className="btn btn-ghost"
              style={{ borderColor: '#e08b7f', color: 'var(--red)' }}
              disabled={busy}
              onClick={handleDelete}
            >
              {busy ? 'Deleting…' : 'Delete This Report'}
            </button>
          </div>
        </details>
      )}
    </>
  );
}
