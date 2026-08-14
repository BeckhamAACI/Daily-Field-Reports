'use client';

import { useState } from 'react';
import RequireAuth from '../RequireAuth';
import ReportForm, { blankFormValues, formValuesToRow } from '../ReportForm';
import { supabase } from '../../lib/supabaseClient';

export default function NewReportPage() {
  return (
    <RequireAuth>
      <div className="wrap">
        <NewReportInner />
      </div>
    </RequireAuth>
  );
}

function NewReportInner() {
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0); // bump to reset the form after a successful save
  const [toastMsg, setToastMsg] = useState('');

  function showToast(t) {
    setToastMsg(t);
    setTimeout(() => setToastMsg(''), 2600);
  }

  async function handleSubmit(formValues) {
    setBusy(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData?.user;
      const row = {
        ...formValuesToRow(formValues),
        created_by: user?.id || null,
        created_by_email: user?.email || null,
      };
      const { error } = await supabase.from('reports').insert(row);
      if (error) throw error;
      showToast(`Saved: ${row.project_number} — ${row.report_date}`);
      setFormKey(k => k + 1); // remounts ReportForm with a fresh blank form
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ReportForm
        key={formKey}
        initialValues={blankFormValues()}
        onSubmit={handleSubmit}
        submitLabel="Submit Report"
        busy={busy}
      />
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  );
}
