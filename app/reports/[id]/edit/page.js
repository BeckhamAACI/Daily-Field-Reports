'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import RequireAuth from '../../../RequireAuth';
import ReportForm, { rowToFormValues, formValuesToRow } from '../../../ReportForm';
import { supabase } from '../../../../lib/supabaseClient';

export default function EditReportPage() {
  return (
    <RequireAuth>
      <div className="wrap">
        <EditReportInner />
      </div>
    </RequireAuth>
  );
}

function EditReportInner() {
  const { id } = useParams();
  const router = useRouter();
  const [row, setRow] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from('reports').select('*').eq('id', id).single();
      if (error) setError('Report not found.');
      else setRow(data);
    })();
  }, [id]);

  function showToast(t) {
    setToastMsg(t);
    setTimeout(() => setToastMsg(''), 2600);
  }

  async function handleSubmit(formValues) {
    setBusy(true);
    try {
      const updates = formValuesToRow(formValues);
      const { error } = await supabase.from('reports').update(updates).eq('id', id);
      if (error) throw error;
      showToast('Changes saved.');
      setTimeout(() => router.push(`/reports/${id}`), 700);
    } finally {
      setBusy(false);
    }
  }

  if (error) return <div className="loading-line">{error}</div>;
  if (!row) return <div className="loading-line">Loading report…</div>;

  return (
    <>
      <Link href={`/reports/${id}`} className="back-link">&larr; Back to Report</Link>
      <div className="detail-head" style={{ marginBottom: 4 }}>
        <div className="titles">
          <div className="p">Editing: {row.project_name || 'Untitled Project'}</div>
          <div className="n">PROJECT #{row.project_number || '—'} &nbsp;|&nbsp; {row.report_date}</div>
        </div>
      </div>

      <ReportForm
        initialValues={rowToFormValues(row)}
        onSubmit={handleSubmit}
        submitLabel="Save Changes"
        busy={busy}
        showClear={false}
        secondaryAction={{ label: 'Cancel', onClick: () => router.push(`/reports/${id}`) }}
      />

      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  );
}
