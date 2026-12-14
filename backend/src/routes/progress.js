const express = require('express');
const { notFutureDate } = require('../utils/validation');

const router = express.Router();

function weeklyProgress(db, userId, endDate = new Date().toISOString().slice(0, 10)) {
  const today = new Date(`${endDate}T00:00:00.000Z`);
  const firstDay = new Date(today);
  firstDay.setUTCDate(firstDay.getUTCDate() - 6);
  const start = firstDay.toISOString().slice(0, 10);
  const end = today.toISOString().slice(0, 10);

  const steps = db.prepare(`
    SELECT date, SUM(steps) AS value FROM activities
    WHERE user_id = ? AND date BETWEEN ? AND ? GROUP BY date
  `).all(userId, start, end);
  const exercise = db.prepare(`
    SELECT date, SUM(duration_minutes) AS value FROM exercises
    WHERE user_id = ? AND date BETWEEN ? AND ? GROUP BY date
  `).all(userId, start, end);
  const water = db.prepare(`
    SELECT date, SUM(amount_ml) AS value FROM water_records
    WHERE user_id = ? AND date BETWEEN ? AND ? GROUP BY date
  `).all(userId, start, end);
  const sleep = db.prepare(`
    SELECT date, duration_hours AS value FROM sleep_records
    WHERE user_id = ? AND date BETWEEN ? AND ?
  `).all(userId, start, end);
  const hasData = steps.length + exercise.length + water.length + sleep.length > 0;
  const byDate = new Map();
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(firstDay);
    date.setUTCDate(date.getUTCDate() + offset);
    byDate.set(date.toISOString().slice(0, 10), {
      date: date.toISOString().slice(0, 10),
      steps: 0,
      exerciseMinutes: 0,
      waterMl: 0,
      sleepHours: null,
    });
  }
  for (const [rows, key] of [[steps, 'steps'], [exercise, 'exerciseMinutes'], [water, 'waterMl'], [sleep, 'sleepHours']]) {
    for (const row of rows) {
      const day = byDate.get(row.date);
      if (day) day[key] = row.value;
    }
  }

  const days = hasData ? Array.from(byDate.values()) : [];
  const totalSteps = days.reduce((sum, day) => sum + day.steps, 0);
  const exerciseMinutes = days.reduce((sum, day) => sum + day.exerciseMinutes, 0);
  const waterMl = days.reduce((sum, day) => sum + day.waterMl, 0);
  const sleepDays = days.filter((day) => day.sleepHours != null);
  const averageSleepHours = sleepDays.length
    ? Number((sleepDays.reduce((sum, day) => sum + day.sleepHours, 0) / sleepDays.length).toFixed(2))
    : null;

  return { days, summary: { totalSteps, exerciseMinutes, waterMl, averageSleepHours } };
}

router.get('/progress/weekly', (req, res) => {
  const endDate = req.query.to
    ? notFutureDate(req.query.to, 'To date')
    : new Date().toISOString().slice(0, 10);
  res.json(weeklyProgress(req.app.locals.db, req.userId, endDate));
});

module.exports = { router, weeklyProgress };
