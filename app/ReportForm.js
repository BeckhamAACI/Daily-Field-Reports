'use client';

import { useState } from 'react';

export const emptyCrew = () => ({ name: '', workers: '', hours: '', work: '' });
export const emptySub = () => ({ name: '', scope: '', count: '' });

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function blankFormValues() {
  return {
    projectNumber: '',
    projectName: '',
    date: todayStr(),
    preparer: '',
    foreman: '',
    weatherCondition: '',
    weatherTemp: '',
    siteCondition: '',
    weatherNotes: '',
    crews: [emptyCrew()],
    extraWork: '',
    coFlag: false,
    subs: [emptySub()],
    toolboxTopic: '',
    safetyNotes: '',
    incidentFlag: false,
    incidentDetails: '',
    lookAhead: '',
    misc: '',
  };
}

// Converts a Supabase `reports` row (snake_case) into the form's field shape.
export function rowToFormValues(r) {
  return {
    projectNumber: r.project_number || '',
    projectName: r.project_name || '',
    date: r.report_date || todayStr(),
    preparer: r.preparer || '',
    foreman: r.foreman || '',
    weatherCondition: r.weather_condition || '',
    weatherTemp: r.weather_temp || '',
    siteCondition: r.site_condition || '',
    weatherNotes: r.weather_notes || '',
    crews: (r.crews && r.crews.length) ? r.crews : [emptyCrew()],
    extraWork: r.extra_work || '',
    coFlag: !!r.co_flag,
    subs: (r.subs && r.subs.length) ? r.subs : [emptySub()],
    toolboxTopic: r.toolbox_topic || '',
    safetyNotes: r.safety_notes || '',
    incidentFlag: !!r.incident_flag,
    incidentDetails: r.incident_details || '',
    lookAhead: r.look_ahead || '',
    misc: r.misc || '',
  };
}

// Converts form field shape into a Supabase `reports` row (snake_case),
// including the flattened search_blob used for keyword search.
export function formValuesToRow(form) {
  const crews = form.crews.filter(c => c.name || c.work || c.workers || c.hours);
  const subs = form.subs.filter(s => s.name || s.scope || s.count);

  const searchBlob = [
    form.projectNumber, form.projectName, form.preparer, form.foreman,
    form.weatherNotes, form.siteCondition,
    ...crews.flatMap(c => [c.name, c.work]),
    form.extraWork,
    ...subs.flatMap(s => [s.name, s.scope]),
    form.toolboxTopic, form.safetyNotes, form.incidentDetails,
    form.lookAhead, form.misc,
  ].filter(Boolean).join(' ').toLowerCase();

  return {
    project_number: form.projectNumber.trim(),
    project_name: form.projectName.trim(),
    report_date: form.date || todayStr(),
    preparer: form.preparer.trim(),
    foreman: form.foreman.trim(),
    weather_condition: form.weatherCondition,
    weather_temp: form.weatherTemp.trim(),
    site_condition: form.siteCondition.trim(),
    weather_notes: form.weatherNotes.trim(),
    crews,
    extra_work: form.extraWork.trim(),
    co_flag: form.coFlag,
    subs,
    toolbox_topic: form.toolboxTopic.trim(),
    safety_notes: form.safetyNotes.trim(),
    incident_flag: form.incidentFlag,
    incident_details: form.incidentDetails.trim(),
    look_ahead: form.lookAhead.trim(),
    misc: form.misc.trim(),
    search_blob: searchBlob,
  };
}

/**
 * Renders the full report form. Purely presentational/stateful about the
 * fields — the parent page decides what happens on submit (insert vs update).
 *
 * Props:
 *   initialValues: form-shape object (see blankFormValues / rowToFormValues)
 *   onSubmit(formValues): async function, called with the current field values
 *   submitLabel: text for the primary button
 *   busy: whether a save is in flight (disables the button, shows saving text)
 *   secondaryAction: optional { label, onClick } rendered next to Submit (e.g. Cancel)
 *   showClear: whether to show a "Clear Form" button (default true)
 */
export default function ReportForm({ initialValues, onSubmit, submitLabel, busy, secondaryAction, showClear = true }) {
  const [form, setForm] = useState(initialValues);
  const [toastMsg, setToastMsg] = useState('');

  function set(field, value) {
    setForm(f => ({ ...f, [field]: value }));
  }
  function setCrew(i, field, value) {
    setForm(f => {
      const crews = f.crews.slice();
      crews[i] = { ...crews[i], [field]: value };
      return { ...f, crews };
    });
  }
  function setSub(i, field, value) {
    setForm(f => {
      const subs = f.subs.slice();
      subs[i] = { ...subs[i], [field]: value };
      return { ...f, subs };
    });
  }
  function showToast(text) {
    setToastMsg(text);
    setTimeout(() => setToastMsg(''), 2600);
  }

  async function handleSubmit() {
    if (!form.projectNumber.trim() || !form.projectName.trim()) {
      showToast('Please enter at least a Project # and Project Name.');
      return;
    }
    try {
      await onSubmit(form);
    } catch (err) {
      console.error(err);
      showToast('Something went wrong saving this report. Please try again.');
    }
  }

  return (
    <>
      <div className="sec">
        <div className="sec-head"><span className="num">1</span><h2>Job Info</h2></div>
        <div className="sec-body">
          <div className="grid3">
            <div className="field">
              <label>Project #</label>
              <input className="mono-input" value={form.projectNumber} onChange={e => set('projectNumber', e.target.value)} placeholder="e.g. 24-118" />
            </div>
            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label>Project Name</label>
              <input value={form.projectName} onChange={e => set('projectName', e.target.value)} placeholder="e.g. Riverside Pump Station" />
            </div>
          </div>
          <div className="grid3">
            <div className="field">
              <label>Date</label>
              <input type="date" value={form.date} onChange={e => set('date', e.target.value)} />
            </div>
            <div className="field">
              <label>Preparer Name</label>
              <input value={form.preparer} onChange={e => set('preparer', e.target.value)} />
            </div>
            <div className="field">
              <label>Foreman Name</label>
              <input value={form.foreman} onChange={e => set('foreman', e.target.value)} />
            </div>
          </div>
        </div>
      </div>

      <div className="sec">
        <div className="sec-head"><span className="num">2</span><h2>Weather &amp; Site Conditions</h2><span className="hint">manual entry</span></div>
        <div className="sec-body">
          <div className="grid3">
            <div className="field">
              <label>Condition</label>
              <select value={form.weatherCondition} onChange={e => set('weatherCondition', e.target.value)}>
                <option value="">Select...</option>
                <option>Clear</option><option>Partly Cloudy</option><option>Overcast</option>
                <option>Rain</option><option>Thunderstorms</option><option>Snow</option>
                <option>Windy</option><option>Fog</option>
              </select>
            </div>
            <div className="field">
              <label>Temp Range (°F)</label>
              <input className="mono-input" value={form.weatherTemp} onChange={e => set('weatherTemp', e.target.value)} placeholder="e.g. 58-74" />
            </div>
            <div className="field">
              <label>Ground / Site Condition</label>
              <input value={form.siteCondition} onChange={e => set('siteCondition', e.target.value)} placeholder="e.g. Dry, muddy after AM rain" />
            </div>
          </div>
          <div className="field">
            <label>Weather Comments</label>
            <textarea value={form.weatherNotes} onChange={e => set('weatherNotes', e.target.value)} placeholder="Delays caused by weather, wind holds, etc." />
          </div>
        </div>
      </div>

      <div className="sec">
        <div className="sec-head"><span className="num">3</span><h2>Crews &amp; Summary of Work</h2></div>
        <div className="sec-body">
          <div className="rows">
            {form.crews.map((c, i) => (
              <div className="row-item" key={i}>
                <input placeholder="Crew name (e.g. Concrete Crew A)" value={c.name} onChange={e => setCrew(i, 'name', e.target.value)} />
                <input type="number" placeholder="# Workers" value={c.workers} onChange={e => setCrew(i, 'workers', e.target.value)} />
                <input className="mono-input" placeholder="Hours" value={c.hours} onChange={e => setCrew(i, 'hours', e.target.value)} />
                <input placeholder="Work performed" value={c.work} onChange={e => setCrew(i, 'work', e.target.value)} />
                <button type="button" className="row-rm" onClick={() => setForm(f => ({ ...f, crews: f.crews.filter((_, idx) => idx !== i) }))}>&times;</button>
              </div>
            ))}
          </div>
          <button type="button" className="add-row" onClick={() => setForm(f => ({ ...f, crews: [...f.crews, emptyCrew()] }))}>+ Add Crew</button>
        </div>
      </div>

      <div className="sec">
        <div className="sec-head"><span className="num">4</span><h2>Extra Work Performed</h2></div>
        <div className="sec-body">
          <div className="field">
            <textarea value={form.extraWork} onChange={e => set('extraWork', e.target.value)} placeholder="Describe any work outside the base scope..." />
          </div>
          <div className="toggle-row">
            <input type="checkbox" id="co-flag" checked={form.coFlag} onChange={e => set('coFlag', e.target.checked)} />
            <label htmlFor="co-flag" style={{ marginBottom: 0 }}>This extra work needs a change order / T&amp;M ticket</label>
          </div>
        </div>
      </div>

      <div className="sec">
        <div className="sec-head"><span className="num">5</span><h2>Subcontractors Onsite</h2></div>
        <div className="sec-body">
          <div className="rows">
            {form.subs.map((s, i) => (
              <div className="row-item sub-row" key={i}>
                <input placeholder="Subcontractor name" value={s.name} onChange={e => setSub(i, 'name', e.target.value)} />
                <input placeholder="Scope of work today" value={s.scope} onChange={e => setSub(i, 'scope', e.target.value)} />
                <input type="number" placeholder="# Onsite" value={s.count} onChange={e => setSub(i, 'count', e.target.value)} />
                <button type="button" className="row-rm" onClick={() => setForm(f => ({ ...f, subs: f.subs.filter((_, idx) => idx !== i) }))}>&times;</button>
              </div>
            ))}
          </div>
          <button type="button" className="add-row" onClick={() => setForm(f => ({ ...f, subs: [...f.subs, emptySub()] }))}>+ Add Subcontractor</button>
        </div>
      </div>

      <div className="sec">
        <div className="sec-head"><span className="num">6</span><h2>Safety</h2></div>
        <div className="sec-body">
          <div className="field">
            <label>Toolbox Talk Topic (if any)</label>
            <input value={form.toolboxTopic} onChange={e => set('toolboxTopic', e.target.value)} placeholder="e.g. Ladder safety" />
          </div>
          <div className="field">
            <label>Safety Notes / Observations</label>
            <textarea value={form.safetyNotes} onChange={e => set('safetyNotes', e.target.value)} />
          </div>
          <div className="toggle-row">
            <input type="checkbox" id="incident-flag" checked={form.incidentFlag} onChange={e => set('incidentFlag', e.target.checked)} />
            <label htmlFor="incident-flag" style={{ marginBottom: 0 }}>An incident, near-miss, or injury occurred today</label>
          </div>
          {form.incidentFlag && (
            <div className="conditional">
              <label>Incident Details</label>
              <textarea value={form.incidentDetails} onChange={e => set('incidentDetails', e.target.value)} placeholder="What happened, who was involved, action taken..." />
            </div>
          )}
        </div>
      </div>

      <div className="sec">
        <div className="sec-head"><span className="num">7</span><h2>Look Ahead &ndash; Plan for Tomorrow</h2></div>
        <div className="sec-body">
          <div className="field"><textarea value={form.lookAhead} onChange={e => set('lookAhead', e.target.value)} /></div>
        </div>
      </div>

      <div className="sec">
        <div className="sec-head"><span className="num">8</span><h2>Miscellaneous Notes</h2></div>
        <div className="sec-body">
          <div className="field"><textarea value={form.misc} onChange={e => set('misc', e.target.value)} /></div>
        </div>
      </div>

      <div className="submitbar">
        <span className="msg">{busy ? 'Saving…' : 'Fill out the report above, then submit.'}</span>
        <div style={{ display: 'flex', gap: 10 }}>
          {secondaryAction && (
            <button className="btn btn-ghost" type="button" onClick={secondaryAction.onClick}>{secondaryAction.label}</button>
          )}
          {showClear && (
            <button className="btn btn-ghost" type="button" onClick={() => setForm(initialValues)}>Clear Form</button>
          )}
          <button className="btn btn-primary" type="button" disabled={busy} onClick={handleSubmit}>
            {busy ? 'Saving…' : submitLabel}
          </button>
        </div>
      </div>

      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  );
}
