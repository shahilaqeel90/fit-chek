import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { FormField, InlineMessage, PageTitle, Panel, RequestState } from '../components/Ui.jsx';
import useApiData from '../hooks/useApiData.js';
import { getErrorMessage } from '../services/api.js';
import { createExercise, deleteExercise, updateExercise } from '../services/fitnessService.js';

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

const blankExercise = () => ({ name: '', durationMinutes: '', date: today(), notes: '' });
const getRecords = (data) => Array.isArray(data) ? data : data?.records || [];

export default function Exercises({ notify }) {
  const [form, setForm] = useState(blankExercise);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const exercises = useApiData('/exercises');
  const records = getRecords(exercises.data);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    const payload = { ...form, name: form.name.trim(), durationMinutes: Number(form.durationMinutes) };
    try {
      if (editingId) {
        await updateExercise(editingId, payload);
        notify('Exercise updated.');
      } else {
        await createExercise(payload);
        notify('Exercise saved.');
      }
      setForm(blankExercise());
      setEditingId(null);
      await exercises.reload();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function removeRecord(id) {
    if (!window.confirm('Delete this exercise record?')) return;
    try {
      await deleteExercise(id);
      notify('Exercise deleted.');
      await exercises.reload();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  }

  function editRecord(record) {
    setEditingId(record.id);
    setForm({
      name: record.name || record.exerciseType || '',
      durationMinutes: record.durationMinutes ?? record.duration ?? '',
      date: record.date?.slice(0, 10) || today(),
      notes: record.notes || '',
    });
  }

  return (
    <>
      <PageTitle eyebrow="STRENGTHEN YOUR ROUTINE" title="Exercise tracking" description="Keep a record of the workouts that help you feel stronger." />
      <div className="two-column-layout">
        <Panel title={editingId ? 'Edit exercise' : 'Add exercise'} subtitle="Record a workout or exercise session">
          <form onSubmit={handleSubmit}>
            <InlineMessage message={error} />
            <FormField label="Exercise or workout" name="name" value={form.name} onChange={handleChange} placeholder="e.g. Strength training" min="2" max="80" required />
            <div className="row">
              <div className="col-sm-6"><FormField label="Duration (minutes)" name="durationMinutes" type="number" value={form.durationMinutes} onChange={handleChange} min="1" max="1440" required /></div>
              <div className="col-sm-6"><FormField label="Date" name="date" type="date" value={form.date} onChange={handleChange} max={today()} required /></div>
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="notes">Notes <span className="optional-label">(optional)</span></label>
              <textarea className="form-control" id="notes" name="notes" rows="3" maxLength="300" value={form.notes} onChange={handleChange} placeholder="Anything you’d like to remember?" />
            </div>
            <div className="form-actions">
              {editingId && <button className="btn btn-outline-secondary" type="button" onClick={() => { setEditingId(null); setForm(blankExercise()); }}>Cancel</button>}
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? <><span className="spinner-border spinner-border-sm me-2" />Saving…</> : <><Icon name={editingId ? 'edit' : 'plus'} size={17} />{editingId ? 'Save changes' : 'Save exercise'}</>}
              </button>
            </div>
          </form>
        </Panel>

        <Panel title="Exercise log" subtitle="Your recorded sessions">
          <RequestState loading={exercises.loading} error={exercises.error} onRetry={exercises.reload} empty={!records.length} emptyMessage="No exercise sessions recorded yet.">
            <div className="record-list">
              {records.map((record) => (
                <article className="record-row" key={record.id}>
                  <span className="record-icon record-icon-peach"><Icon name="dumbbell" size={18} /></span>
                  <div className="record-copy"><strong>{record.name || record.exerciseType || 'Exercise'}</strong><span>{record.durationMinutes ?? record.duration ?? '—'} min · {record.date?.slice(0, 10) || 'Date unavailable'}</span>{record.notes && <span className="record-note">{record.notes}</span>}</div>
                  <div className="record-actions">
                    <button className="icon-button" type="button" onClick={() => editRecord(record)} aria-label="Edit exercise"><Icon name="edit" size={16} /></button>
                    <button className="icon-button icon-button-danger" type="button" onClick={() => removeRecord(record.id)} aria-label="Delete exercise"><Icon name="trash" size={16} /></button>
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
