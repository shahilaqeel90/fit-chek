import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

export default function WeeklyChart({ days = [], metric = 'steps', type = 'line', label }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !days.length) return undefined;
    const labels = days.map((day) => {
      const date = new Date(`${day.date}T00:00:00`);
      return Number.isNaN(date.getTime()) ? day.date : date.toLocaleDateString(undefined, { weekday: 'short' });
    });
    const chart = new Chart(canvasRef.current, {
      type,
      data: {
        labels,
        datasets: [{
          label: label || metric,
          data: days.map((day) => day[metric] ?? null),
          borderColor: '#3c765c',
          backgroundColor: type === 'bar' ? '#9ccbb0' : 'rgba(80, 145, 105, 0.14)',
          borderWidth: 2,
          fill: type === 'line',
          tension: 0.35,
          pointRadius: 3,
          pointHoverRadius: 5,
          borderRadius: type === 'bar' ? 7 : 0,
          spanGaps: false,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { backgroundColor: '#172d23', padding: 11, displayColors: false },
        },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { color: '#87938b', font: { family: 'Inter, sans-serif', size: 11 } } },
          y: { beginAtZero: true, grid: { color: '#edf0ed' }, border: { display: false }, ticks: { color: '#87938b', precision: 0, font: { family: 'Inter, sans-serif', size: 11 } } },
        },
      },
    });
    return () => chart.destroy();
  }, [days, label, metric, type]);

  return <div className="chart-wrap"><canvas ref={canvasRef} aria-label={`${label || metric} for the last seven days`} role="img" /></div>;
}
