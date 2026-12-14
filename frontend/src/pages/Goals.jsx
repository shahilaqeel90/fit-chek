import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { FormField, InlineMessage, PageTitle, Panel, RequestState } from '../components/Ui.jsx';
import useApiData from '../hooks/useApiData.js';
import { getErrorMessage } from '../services/api.js';
import { deleteGoals, saveGoals } from '../services/fitnessService.js';

const goalFields = [
  { name: 'steps', label: 'Daily step goal', type: 'number', unit: 'steps', icon: 'activity', min: 1, max: 100000, step: 1 },
  { name: 'exerciseMinutes', label: 'Exercise goal', type: 'number', unit: 'minutes', icon: 'dumbbell', min: 1, max: 1440, step: 1 },
  { name: 'waterMl', label: 'Water goal', type: 'number', unit: 'ml', icon: 'drop', min: 1, max: 20000, step: 1 },
  { name: 'sleepHours', label: 'Sleep goal', type: 'number', unit: 'hours', icon: 'sleep', min: 0.1, max: 24, step: 0.1 },
];

function today() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export default function Goals({ notify }) {
  const goals = useApiData('/goals');
  const dashboard = useApiData('/dashboard', { date: today() });
  const [values, setValues] = useState({ steps: '', exerciseMinutes: '', waterMl: '', sleepHours: '' });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!goals.data) return;
    setValues({
      steps: goals.data.steps ?? goals.data.dailySteps ?? '',
      exerciseMinutes: goals.data.exerciseMinutes ?? goals.data.exerciseDurationMinutes ?? '',
      waterMl: goals.data.waterMl ?? goals.data.waterTargetMl ?? '',
      sleepHours: goals.data.sleepHours ?? goals.data.sleepTargetHours ?? '',
    });
  }, [goals.data]);

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    const payload = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, Number(value)]));
    try {
      await saveGoals(payload);
      notify('Daily goals saved.');
      await goals.reload();
      await dashboard.reload();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete all your daily goals?')) return;
    setError('');
    setDeleting(true);
    try {
      await deleteGoals();
      setValues({ steps: '', exerciseMinutes: '', waterMl: '', sleepHours: '' });
      notify('Daily goals deleted.');
      await goals.reload();
      await dashboard.reload();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setDeleting(false);
    }
  }

  const actual = dashboard.data || {};
  const actualValues = {
    steps: actual.steps,
    exerciseMinutes: actual.exerciseMinutes,
    waterMl: actual.waterMl,
    sleepHours: actual.sleepHours,
  };
  const configured = goalFields.filter((field) => Number(values[field.name]) > 0 && actualValues[field.name] != null);
  const goalCompletion = configured.length
    ? configured.reduce((sum, field) => sum + Math.min(100, (Number(actualValues[field.name]) / Number(values[field.name])) * 100), 0) / configured.length
    : null;

  return (
    <>
      <PageTitle eyebrow="AIM FOR WHAT FEELS RIGHT" title="Daily goals" description="Choose a few intentions to help guide your everyday routine." />
      <div className="goal-overview">
        <div className="goal-overview-icon"><Icon name="goal" size={23} /></div>
        <div className="goal-overview-copy">
          <strong>{goalCompletion == null ? 'Your goals, your pace.' : `${Math.round(goalCompletion)}% of today’s goals`}</strong>
          <span>{goalCompletion == null ? 'Set personal targets below to start tracking your progress.' : 'Progress is calculated from today’s recorded activity.'}</span>
        </div>
        <div className="goal-overview-progress">
          <div className="progress" role="progressbar" aria-label="Daily goal completion" aria-valuenow={goalCompletion || 0} aria-valuemin="0" aria-valuemax="100">
            <div className="progress-bar" style={{ width: `${goalCompletion || 0}%` }} />
          </div>
        </div>
      </div>

      <Panel title="Your daily targets" subtitle="You can change your goals whenever they stop feeling right.">
        <RequestState loading={goals.loading}>
          <form onSubmit={handleSubmit}>
            <InlineMessage message={error || goals.error} />
            <div className="goal-fields-grid">
              {goalFields.map((field) => (
                <div className="goal-field-card" key={field.name}>
                  <div className={`goal-field-icon goal-field-${field.name}`}><Icon name={field.icon} size={19} /></div>
                  <FormField
                    label={field.label}
                    name={field.name}
                    type="number"
                    value={values[field.name]}
                    onChange={handleChange}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    required
                  />
                  <span className="goal-unit">{field.unit}</span>
                </div>
              ))}
            </div>
            <div className="goal-form-footer">
              <span className="form-text">Set a target for each habit. Your progress is personal.</span>
              <div className="d-flex gap-2">
                {goals.data?.id != null && <button type="button" className="btn btn-outline-danger" onClick={handleDelete} disabled={saving || deleting}>{deleting ? 'Deleting…' : 'Delete goals'}</button>}
                <button type="submit" className="btn btn-primary" disabled={saving || deleting}>
                  {saving ? <><span className="spinner-border spinner-border-sm me-2" />Saving…</> : 'Save goals'}
                </button>
              </div>
            </div>
          </form>
        </RequestState>
      </Panel>
    </>
  );
}
