import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { FormField, InlineMessage, PageTitle, Panel, RequestState } from '../components/Ui.jsx';
import useApiData from '../hooks/useApiData.js';
import { getErrorMessage } from '../services/api.js';
import { addWaterRecord, deleteWaterRecord, updateWaterRecord } from '../services/fitnessService.js';

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function recordsFrom(data) {
  return Array.isArray(data) ? data : data?.records || [];
}

export default function Water({ notify }) {
  const date = today();
  const water = useApiData('/water', { date });
  const goals = useApiData('/goals');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const data = water.data || {};
  const records = recordsFrom(water.data);
  const recordTotal = records.reduce((sum, record) => sum + Number(record.amountMl ?? record.quantityMl ?? 0), 0);
  const total = data.totalMl ?? data.totalAmountMl ?? (records.length ? recordTotal : null);
  const target = goals.data?.waterMl ?? goals.data?.waterTargetMl ?? null;
  const remaining = total != null && target != null ? Math.max(0, Number(target) - Number(total)) : null;
  const percent = total != null && target > 0 ? Math.min(100, (Number(total) / Number(target)) * 100) : 0;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const record = { amountMl: Number(amount), date };
      if (editingId) {
        await updateWaterRecord(editingId, record);
        notify('Water entry updated.');
      } else {
        await addWaterRecord(record);
        notify('Water intake added.');
      }
      setAmount('');
      setEditingId(null);
      await water.reload();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  function startEdit(record) {
    setEditingId(record.id);
    setAmount(String(record.amountMl ?? record.quantityMl ?? ''));
    setError('');
  }

  async function removeRecord(id) {
    if (!window.confirm('Delete this water entry?')) return;
    try {
      await deleteWaterRecord(id);
      if (editingId === id) {
        setEditingId(null);
        setAmount('');
      }
      notify('Water entry deleted.');
      await water.reload();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  }

  return (
    <>
      <PageTitle eyebrow="A MOMENT TO REFILL" title="Water intake" description="Keep your hydration visible, one glass at a time." />
      <div className="water-summary">
        <Panel title="Today’s hydration" subtitle={`Water recorded on ${new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}`}>
          <RequestState loading={water.loading} error={water.error} onRetry={water.reload}>
            <div className="water-meter-row">
              <div className="water-amount"><strong>{total == null ? '—' : Number(total).toLocaleString()}</strong><span>ml today</span></div>
              <div className="water-target">{goals.loading ? 'Loading daily target…' : goals.error ? 'Could not load your daily target' : target == null ? 'Daily target not set' : `of ${Number(target).toLocaleString()} ml target`}</div>
            </div>
            <div className="progress water-progress" role="progressbar" aria-label="Water target progress" aria-valuenow={percent} aria-valuemin="0" aria-valuemax="100">
              <div className="progress-bar" style={{ width: `${percent}%` }} />
            </div>
            <div className="water-progress-caption">
              <span>{goals.error ? 'Your goal could not be loaded.' : remaining == null ? 'Set a goal to see what’s left' : `${remaining.toLocaleString()} ml to go`}</span>
              <button type="button" className="text-link" onClick={() => { window.location.hash = '/goals'; }}>Edit target <Icon name="chevron" size={14} /></button>
            </div>
          </RequestState>
        </Panel>
        <div className="water-side-card">
          <span className="water-side-icon"><Icon name="drop" size={23} /></span>
          <div className="eyebrow">YOUR DAILY PRACTICE</div>
          <p>Small sips throughout the day can make hydration easier to remember.</p>
        </div>
      </div>

      <div className="two-column-layout water-lower">
        <Panel title={editingId ? 'Edit water entry' : 'Add water'} subtitle="Record the amount you’ve had">
          <form onSubmit={handleSubmit}>
            <InlineMessage message={error} />
            <FormField label="Amount (millilitres)" name="amount" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} min="1" max="10000" step="1" placeholder="e.g. 250" required />
            {editingId && <button type="button" className="btn btn-outline-secondary me-2" onClick={() => { setEditingId(null); setAmount(''); setError(''); }}>Cancel</button>}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <><span className="spinner-border spinner-border-sm me-2" />Saving…</> : <><Icon name={editingId ? 'edit' : 'plus'} size={17} />{editingId ? 'Save changes' : 'Add water'}</>}
            </button>
          </form>
        </Panel>
        <Panel title="Today’s entries" subtitle="Individual water records">
          <RequestState loading={water.loading} error={water.error} onRetry={water.reload} empty={!records.length} emptyMessage="No water intake logged yet today.">
            <div className="record-list">
              {records.map((record) => (
                <article className="record-row" key={record.id}>
                  <span className="record-icon record-icon-blue"><Icon name="drop" size={18} /></span>
                  <div className="record-copy"><strong>{Number(record.amountMl ?? record.quantityMl ?? 0).toLocaleString()} ml</strong><span>{record.time ? new Date(record.time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : record.date?.slice(0, 10) || 'Today'}</span></div>
                  <div className="record-actions">
                    <button className="icon-button" type="button" onClick={() => startEdit(record)} aria-label="Edit water entry"><Icon name="edit" size={16} /></button>
                    <button className="icon-button icon-button-danger" type="button" onClick={() => removeRecord(record.id)} aria-label="Delete water entry"><Icon name="trash" size={16} /></button>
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
