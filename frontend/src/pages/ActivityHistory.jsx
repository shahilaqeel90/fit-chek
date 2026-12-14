import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { FormField, InlineMessage, PageTitle, Panel, RequestState } from '../components/Ui.jsx';
import useApiData from '../hooks/useApiData.js';
import { getErrorMessage } from '../services/api.js';
import { deleteActivity, updateActivity } from '../services/fitnessService.js';

const getRecords = (data) => Array.isArray(data) ? data : data?.records || data?.activities || [];

export default function ActivityHistory({ notify }) {
  const [filters, setFilters] = useState({ from: '', to: '', type: '' });
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const history = useApiData('/history', filters);
  const records = getRecords(history.data);

  function updateFilter(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value });
  }

  function startEdit(record) {
    setEditing({
      id: record.id,
      type: record.type || record.activityType || 'walking',
      durationMinutes: record.durationMinutes ?? record.duration ?? '',
      steps: record.steps ?? '',
      date: record.date?.slice(0, 10) || '',
    });
    setError('');
  }

  function updateEdit(event) {
    setEditing({ ...editing, [event.target.name]: event.target.value });
  }

  async function saveEdit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await updateActivity(editing.id, {
        type: editing.type,
        durationMinutes: Number(editing.durationMinutes),
        steps: Number(editing.steps || 0),
        date: editing.date,
      });
      notify('Activity updated.');
      setEditing(null);
      await history.reload();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function removeRecord(id) {
    if (!window.confirm('Delete this activity record?')) return;
    try {
      await deleteActivity(id);
      notify('Activity deleted.');
      await history.reload();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  }

  return (
    <>
      <PageTitle eyebrow="YOUR JOURNEY, OVER TIME" title="Activity history" description="Look back at your activity and update a record when you need to." />
      {editing && (
        <Panel title="Edit activity" className="history-edit-panel">
          <form onSubmit={saveEdit}>
            <InlineMessage message={error} />
            <div className="history-edit-grid">
              <FormField label="Activity type" name="type" value={editing.type} onChange={updateEdit} required options={[
                { value: 'walking', label: 'Walking' },
                { value: 'running', label: 'Running' },
                { value: 'cycling', label: 'Cycling' },
                { value: 'other', label: 'Other' },
              ]} />
              <FormField label="Duration (minutes)" name="durationMinutes" type="number" value={editing.durationMinutes} onChange={updateEdit} min="1" max="1440" required />
              <FormField label="Steps" name="steps" type="number" value={editing.steps} onChange={updateEdit} min="0" max="200000" />
              <FormField label="Date" name="date" type="date" value={editing.date} onChange={updateEdit} required />
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-outline-secondary" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>
        </Panel>
      )}
      <Panel title="Find a record" subtitle="Filter by date range or activity type">
        <div className="history-filters">
          <FormField label="From" name="from" type="date" value={filters.from} onChange={updateFilter} />
          <FormField label="To" name="to" type="date" value={filters.to} onChange={updateFilter} />
          <FormField label="Activity type" name="type" value={filters.type} onChange={updateFilter} options={[
            { value: '', label: 'All activities' },
            { value: 'walking', label: 'Walking' },
            { value: 'running', label: 'Running' },
            { value: 'cycling', label: 'Cycling' },
            { value: 'other', label: 'Other' },
          ]} />
          <button type="button" className="btn btn-outline-secondary filter-reset" onClick={() => setFilters({ from: '', to: '', type: '' })}><Icon name="history" size={16} />Clear filters</button>
        </div>
      </Panel>
      <Panel title="Your activity" subtitle={`${records.length} ${records.length === 1 ? 'record' : 'records'} returned`}>
        <RequestState loading={history.loading} error={history.error} onRetry={history.reload} empty={!records.length} emptyMessage="No activities match these filters. Try another date range or log a new activity.">
          <div className="table-responsive">
            <table className="table data-table align-middle mb-0">
              <thead><tr><th>Date</th><th>Activity</th><th>Duration</th><th>Steps</th><th className="text-end">Actions</th></tr></thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>{record.date?.slice(0, 10) || '—'}</td>
                    <td><span className="activity-type-cell"><span className="record-icon record-icon-small"><Icon name="activity" size={15} /></span>{(record.type || record.activityType || 'Activity').replace(/^./, (letter) => letter.toUpperCase())}</span></td>
                    <td>{record.durationMinutes ?? record.duration ?? '—'} min</td>
                    <td>{record.steps == null ? '—' : Number(record.steps).toLocaleString()}</td>
                    <td><div className="record-actions justify-content-end">
                      <button className="icon-button" type="button" onClick={() => startEdit(record)} aria-label="Edit activity"><Icon name="edit" size={16} /></button>
                      <button className="icon-button icon-button-danger" type="button" onClick={() => removeRecord(record.id)} aria-label="Delete activity"><Icon name="trash" size={16} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </RequestState>
      </Panel>
    </>
  );
}
