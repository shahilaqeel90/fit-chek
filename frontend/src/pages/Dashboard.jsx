import useApiData from '../hooks/useApiData.js';
import { MetricCard, PageTitle, Panel, RequestState } from '../components/Ui.jsx';
import WeeklyChart from '../components/WeeklyChart.jsx';
import Icon from '../components/Icon.jsx';

function localDate() {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function display(value, digits = 0) {
  if (value == null || value === '') return null;
  return Number(value).toLocaleString(undefined, { maximumFractionDigits: digits });
}

export default function Dashboard() {
  const date = localDate();
  const dashboard = useApiData('/dashboard', { date });
  const weekly = useApiData('/progress/weekly', { to: date });
  const stats = dashboard.data || {};
  const days = Array.isArray(weekly.data) ? weekly.data : weekly.data?.days || [];

  const shortcuts = [
    { title: 'Log activity', detail: 'Walking, running & more', icon: 'activity', route: 'activities' },
    { title: 'Add water', detail: 'Keep your hydration in view', icon: 'drop', route: 'water' },
    { title: 'Log sleep', detail: 'Make rest part of the plan', icon: 'sleep', route: 'sleep' },
  ];

  return (
    <>
      <PageTitle eyebrow="YOUR DAILY SNAPSHOT" title="A good day starts with you." description="A clear picture of your habits, one day at a time." />
      <div className="welcome-strip">
        <div><span className="welcome-label">TODAY</span><strong>{new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</strong></div>
        <span className="welcome-note">Progress is personal. Keep your own pace.</span>
        <span className="welcome-leaf">✳</span>
      </div>

      <div className="section-heading-row"><div><h2 className="section-title">Your daily progress</h2><p className="section-caption">Today’s activity at a glance</p></div></div>
      <RequestState loading={dashboard.loading} error={dashboard.error} onRetry={dashboard.reload}>
        <div className="metrics-grid">
          <MetricCard label="Steps" value={display(stats.steps)} unit="steps" icon="activity" tone="green" detail="Daily movement" />
          <MetricCard label="Exercise" value={display(stats.exerciseMinutes)} unit="min" icon="dumbbell" tone="peach" detail="Active minutes" />
          <MetricCard label="Water" value={display(stats.waterMl)} unit="ml" icon="drop" tone="blue" detail="Hydration today" />
          <MetricCard label="Sleep" value={display(stats.sleepHours, 1)} unit="hrs" icon="sleep" tone="lavender" detail="Last recorded" />
        </div>
      </RequestState>

      <div className="dashboard-lower-grid">
        <Panel title="Your week in motion" subtitle="Activity recorded over the last 7 days" action={<span className="panel-tag"><Icon name="chart" size={14} /> WEEKLY</span>}>
          <RequestState
            loading={weekly.loading}
            error={weekly.error}
            onRetry={weekly.reload}
            empty={!days.length}
            emptyMessage="No weekly activity yet. Start by logging an activity."
          >
            <WeeklyChart days={days} metric="steps" label="Steps" />
          </RequestState>
        </Panel>
        <Panel title="Goal progress" subtitle="Your goals, measured against today">
          {dashboard.error ? (
            <div className="muted-note">Connect to the FitTrack API to see your goal progress.</div>
          ) : stats.goalCompletionPercent == null ? (
            <div className="goal-empty"><div className="goal-ring goal-ring-empty"><Icon name="goal" size={21} /></div><div><strong>No goal data yet</strong><span>Set a daily goal to see your progress here.</span></div></div>
          ) : (
            <div className="goal-progress-content">
              <div className="goal-ring" style={{ '--progress': `${Math.min(100, Math.max(0, Number(stats.goalCompletionPercent)))}%` }}>
                <div><strong>{display(stats.goalCompletionPercent)}%</strong><span>complete</span></div>
              </div>
              <div><strong>Every step counts.</strong><span>Your combined daily goal progress.</span></div>
            </div>
          )}
          <button type="button" className="text-link goal-link" onClick={() => { window.location.hash = '/goals'; }}>
            View your goals <Icon name="chevron" size={15} />
          </button>
        </Panel>
      </div>

      <section className="quick-actions-section">
        <div className="section-heading-row"><div><h2 className="section-title">Make a note of it</h2><p className="section-caption">A little tracking goes a long way</p></div></div>
        <div className="quick-actions-grid">
          {shortcuts.map((shortcut) => (
            <button type="button" className="quick-action" key={shortcut.route} onClick={() => { window.location.hash = `/${shortcut.route}`; }}>
              <span className="quick-action-icon"><Icon name={shortcut.icon} size={19} /></span>
              <span className="quick-action-copy"><strong>{shortcut.title}</strong><span>{shortcut.detail}</span></span>
              <Icon name="chevron" size={17} className="quick-action-arrow" />
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
