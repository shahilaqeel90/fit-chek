const express = require('express');
const { getGoals } = require('./goals');
const { notFutureDate } = require('../utils/validation');

const router = express.Router();

function dailyStats(db, userId, date) {
  const activity = db.prepare(`
    SELECT COALESCE(SUM(steps), 0) AS steps
    FROM activities WHERE user_id = ? AND date = ?
  `).get(userId, date);
  const exercise = db.prepare(`
    SELECT COALESCE(SUM(duration_minutes), 0) AS exerciseMinutes
    FROM exercises WHERE user_id = ? AND date = ?
  `).get(userId, date);
  const water = db.prepare(`
    SELECT COALESCE(SUM(amount_ml), 0) AS waterMl
    FROM water_records WHERE user_id = ? AND date = ?
  `).get(userId, date);
  const sleep = db.prepare(`
    SELECT duration_hours AS sleepHours
    FROM sleep_records WHERE user_id = ? AND date = ?
  `).get(userId, date);
  const goals = getGoals(db, userId);
  const values = {
    steps: activity.steps,
    exerciseMinutes: exercise.exerciseMinutes,
    waterMl: water.waterMl,
    sleepHours: sleep?.sleepHours ?? null,
  };
  const targets = [
    ['steps', goals.steps],
    ['exerciseMinutes', goals.exerciseMinutes],
    ['waterMl', goals.waterMl],
    ['sleepHours', goals.sleepHours],
  ].filter(([, target]) => Number(target) > 0);
  const goalCompletionPercent = targets.length
    ? Number((targets.reduce((sum, [key, target]) => sum
      + Math.min(100, ((values[key] || 0) / Number(target)) * 100), 0) / targets.length).toFixed(1))
    : null;
  return { ...values, goalCompletionPercent };
}

router.get('/dashboard', (req, res) => {
  const date = req.query.date ? notFutureDate(req.query.date) : new Date().toISOString().slice(0, 10);
  res.json(dailyStats(req.app.locals.db, req.userId, date));
});

module.exports = { dailyStats, router };
