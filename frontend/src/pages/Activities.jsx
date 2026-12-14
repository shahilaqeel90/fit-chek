import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { FormField, InlineMessage, PageTitle, Panel, RequestState } from '../components/Ui.jsx';
import useApiData from '../hooks/useApiData.js';
import { getErrorMessage } from '../services/api.js';
import { createActivity, deleteActivity, updateActivity } from '../services/fitnessService.js';

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

const blankActivity = () => ({ type: 'walking', durationMinutes: '', steps: '', date: today() });

function recordsFrom(data) {
  return Array.isArray(data) ? data : data?.records || [];
}

export default function Activities({ notify }) {
  const [filters, setFilters] = useState({ date: today() });
  const [form, setForm] = useState(blankActivity);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const activities = useApiData('/activities', filters);
  const records = recordsFrom(activities.data);

  function changeField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submitActivity(event) {
    event.preventDefault();
    setFormError('');
    setSaving(true);
    const payload = {
      ...form,
      durationMinutes: Number(form.durationMinutes),
      steps: Number(form.steps || 0),
    };
    try {
      if (editingId) {
        await updateActivity(editingId, payload);
        notify('Activity updated.');
      } else {
        await createActivity(payload);
        notify('Activity saved.');
      }
      setForm(blankActivity());
      setEditingId(null);
      await activities.reload();
    } catch (requestError) {
      setFormError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  function startEdit(activity) {
    setEditingId(activity.id);
    setForm({
      type: activity.type || activity.activityType || 'walking',
      durationMinutes: activity.durationMinutes ?? activity.duration ?? '',
      steps: activity.steps ?? '',
      date: activity.date?.slice(0, 10) || today(),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function removeActivity(id) {
    if (!window.confirm('Delete this activity record?')) return;
    try {
      await deleteActivity(id);
      notify('Activity deleted.');
      await activities.reload();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  }

  return (
    <>
      <PageTitle eyebrow="MOVE YOUR WAY" title="Daily activity" description="Capture the movement that makes your day yours." />
      <div className="two-column-layout">
        <Panel title={editingId ? 'Edit activity' : 'Log an activity'} subtitle="Your activity, in your own words">
          <form onSubmit={submitActivity}>
            <InlineMessage message={formError} />
            <FormField label="Activity type" name="type" value={form.type} onChange={changeField} required options={[
              { value: 'walking', label: 'Walking' },
              { value: 'running', label: 'Running' },
              { value: 'cycling', label: 'Cycling' },
              { value: 'other', label: 'Other' },
            ]} />
            <div className="row">
              <div className="col-sm-6"><FormField label="Duration (minutes)" name="durationMinutes" type="number" value={form.durationMinutes} onChange={changeField} min="1" max="1440" step="1" required /></div>
              <div className="col-sm-6"><FormField label="Steps (optional)" name="steps" type="number" value={form.steps} onChange={changeField} min="0" max="200000" step="1" /></div>
            </div>
            <FormField label="Date" name="date" type="date" value={form.date} onChange={changeField} required max={today()} />
            <div className="form-actions">
              {editingId && <button className="btn btn-outline-secondary" type="button" onClick={() => { setEditingId(null); setForm(blankActivity()); setFormError(''); }}>Cancel</button>}
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? <><span className="spinner-border spinner-border-sm me-2" />Saving…</> : <><Icon name={editingId ? 'edit' : 'plus'} size={17} />{editingId ? 'Save changes' : 'Save activity'}</>}
              </button>
            </div>
          </form>
        </Panel>

        <Panel title="Your day" subtitle="Activity logged for the selected date" action={
          <input className="form-control form-control-sm date-filter" type="date" aria-label="Filter activities by date" value={filters.date} max={today()} onChange={(event) => setFilters({ date: event.target.value })} />
        }>
          <RequestState loading={activities.loading} error={activities.error} onRetry={activities.reload} empty={!records.length} emptyMessage="No activity recorded for this date yet.">
            <div className="record-list">
              {records.map((record) => (
                <article className="record-row" key={record.id}>
                  <span className="record-icon"><Icon name="activity" size={18} /></span>
                  <div className="record-copy"><strong>{(record.type || record.activityType || 'Activity').replace(/^./, (letter) => letter.toUpperCase())}</strong><span>{record.durationMinutes ?? record.duration ?? '—'} min{record.steps != null ? ` · ${Number(record.steps).toLocaleString()} steps` : ''}</span></div>
                  <div className="record-actions">
                    <button className="icon-button" type="button" onClick={() => startEdit(record)} aria-label="Edit activity"><Icon name="edit" size={16} /></button>
                    <button className="icon-button icon-button-danger" type="button" onClick={() => removeActivity(record.id)} aria-label="Delete activity"><Icon name="trash" size={16} /></button>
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
