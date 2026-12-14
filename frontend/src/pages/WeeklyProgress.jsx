import { MetricCard, PageTitle, Panel, RequestState } from '../components/Ui.jsx';
import WeeklyChart from '../components/WeeklyChart.jsx';
import useApiData from '../hooks/useApiData.js';

function today() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function numberOrNull(value) {
  return value == null ? null : Number(value).toLocaleString();
}

export default function WeeklyProgress() {
  const progress = useApiData('/progress/weekly', { to: today() });
  const data = progress.data || {};
  const days = Array.isArray(data) ? data : data.days || [];
  const summary = data.summary || {};

  return (
    <>
      <PageTitle eyebrow="LOOK BACK, KEEP GOING" title="Weekly progress" description="See how your movement and habits have added up over the last seven days." />
      <RequestState loading={progress.loading} error={progress.error} onRetry={progress.reload}>
        {!days.length ? (
          <Panel title="Your week at a glance" subtitle="A visual summary of your recent activity">
            <div className="empty-state weekly-empty">No activity data for this week yet. Once you log activity, your charts and weekly totals will show here.</div>
          </Panel>
        ) : (
          <>
            <div className="metrics-grid weekly-metrics">
              <MetricCard label="Steps this week" value={numberOrNull(summary.totalSteps)} unit="steps" icon="activity" tone="green" detail="Total recorded steps" />
              <MetricCard label="Exercise time" value={numberOrNull(summary.exerciseMinutes)} unit="min" icon="dumbbell" tone="peach" detail="Recorded exercise minutes" />
              <MetricCard label="Water this week" value={numberOrNull(summary.waterMl)} unit="ml" icon="drop" tone="blue" detail="Total water intake" />
              <MetricCard label="Average sleep" value={summary.averageSleepHours == null ? null : Number(summary.averageSleepHours).toFixed(1)} unit="hrs" icon="sleep" tone="lavender" detail="Per recorded sleep day" />
            </div>
            <div className="charts-grid">
              <Panel title="Daily steps" subtitle="A day-by-day view of your recorded steps">
                <WeeklyChart days={days} metric="steps" label="Steps" />
              </Panel>
              <Panel title="Exercise minutes" subtitle="Time spent exercising each day">
                <WeeklyChart days={days} metric="exerciseMinutes" type="bar" label="Exercise minutes" />
              </Panel>
            </div>
            <Panel title="Daily breakdown" subtitle="Your records for each of the last seven days">
              <div className="table-responsive">
                <table className="table data-table align-middle mb-0">
                  <thead><tr><th>Date</th><th>Steps</th><th>Exercise</th><th>Water</th><th>Sleep</th></tr></thead>
                  <tbody>
                    {days.map((day) => (
                      <tr key={day.date}>
                        <td>{day.date ? new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : '—'}</td>
                        <td>{numberOrNull(day.steps) ?? '—'}</td>
                        <td>{day.exerciseMinutes == null ? '—' : `${day.exerciseMinutes} min`}</td>
                        <td>{day.waterMl == null ? '—' : `${numberOrNull(day.waterMl)} ml`}</td>
                        <td>{day.sleepHours == null ? '—' : `${day.sleepHours} hrs`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </>
        )}
      </RequestState>
    </>
  );
}
