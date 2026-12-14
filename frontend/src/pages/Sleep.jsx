import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { FormField, InlineMessage, MetricCard, PageTitle, Panel, RequestState } from '../components/Ui.jsx';
import useApiData from '../hooks/useApiData.js';
import { getErrorMessage } from '../services/api.js';
import { addSleepRecord, deleteSleepRecord, updateSleepRecord } from '../services/fitnessService.js';

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

const getRecords = (data) => Array.isArray(data) ? data : data?.records || [];

export default function Sleep({ notify }) {
  const sleep = useApiData('/sleep', { days: 30, to: today() });
  const [date, setDate] = useState(today());
  const [durationHours, setDurationHours] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const records = getRecords(sleep.data);
  const average = sleep.data?.averageHours ?? sleep.data?.averageSleepHours;

  async function submitSleep(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const record = { date, durationHours: Number(durationHours) };
      if (editingId) {
        await updateSleepRecord(editingId, record);
        notify('Sleep record updated.');
      } else {
        await addSleepRecord(record);
        notify('Sleep record saved.');
      }
      setDurationHours('');
      setEditingId(null);
      await sleep.reload();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  function startEdit(record) {
    setEditingId(record.id);
    setDate(record.date?.slice(0, 10) || today());
    setDurationHours(String(record.durationHours ?? record.hours ?? ''));
    setError('');
  }

  async function removeRecord(id) {
    if (!window.confirm('Delete this sleep record?')) return;
    try {
      await deleteSleepRecord(id);
      if (editingId === id) {
        setEditingId(null);
        setDate(today());
        setDurationHours('');
      }
      notify('Sleep record deleted.');
      await sleep.reload();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  }

  return (
    <>
      <PageTitle eyebrow="REST IS PART OF THE ROUTINE" title="Sleep tracking" description="Notice your rest patterns and make room for recovery." />
      <div className="sleep-summary-grid">
        <MetricCard label="30-day average" value={average == null ? null : Number(average).toFixed(1)} unit="hrs" icon="sleep" tone="lavender" detail="Calculated from recorded sleep days" />
        <div className="sleep-note-card"><Icon name="sleep" size={22} /><div><strong>Recovery matters.</strong><p>Recording your sleep helps you reflect on your routine over time.</p></div></div>
      </div>
      <div className="two-column-layout">
        <Panel title={editingId ? 'Edit sleep record' : 'Log your sleep'} subtitle="Add the hours you slept on a date">
          <form onSubmit={submitSleep}>
            <InlineMessage message={error} />
            <FormField label="Sleep date" name="date" type="date" value={date} onChange={(event) => setDate(event.target.value)} max={today()} required />
            <FormField label="Duration (hours)" name="durationHours" type="number" value={durationHours} onChange={(event) => setDurationHours(event.target.value)} min="0.1" max="24" step="0.1" placeholder="e.g. 7.5" required />
            {editingId && <button type="button" className="btn btn-outline-secondary me-2" onClick={() => { setEditingId(null); setDate(today()); setDurationHours(''); setError(''); }}>Cancel</button>}
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? <><span className="spinner-border spinner-border-sm me-2" />Saving…</> : <><Icon name={editingId ? 'edit' : 'plus'} size={17} />{editingId ? 'Save changes' : 'Save sleep'}</>}
            </button>
          </form>
        </Panel>
        <Panel title="Recent sleep" subtitle="Records from the last 30 days">
          <RequestState loading={sleep.loading} error={sleep.error} onRetry={sleep.reload} empty={!records.length} emptyMessage="No sleep records yet. Add your first record to start seeing patterns.">
            <div className="record-list">
              {records.map((record) => (
                <article className="record-row" key={record.id}>
                  <span className="record-icon record-icon-lavender"><Icon name="sleep" size={18} /></span>
                  <div className="record-copy"><strong>{Number(record.durationHours ?? record.hours ?? 0).toFixed(1)} hours</strong><span>{record.date?.slice(0, 10) || 'Date unavailable'}</span></div>
                  <div className="record-actions">
                    <button className="icon-button" type="button" onClick={() => startEdit(record)} aria-label="Edit sleep record"><Icon name="edit" size={16} /></button>
                    <button className="icon-button icon-button-danger" type="button" onClick={() => removeRecord(record.id)} aria-label="Delete sleep record"><Icon name="trash" size={16} /></button>
                  </div>
                </article>
              ))}
            </div>
          </RequestState>
        </Panel>
      </div>
    </>
  );
}
