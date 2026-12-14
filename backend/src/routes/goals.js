const express = require('express');
const { numberValue, recordId, requireBody } = require('../utils/validation');

const router = express.Router();

function getGoals(db, userId) {
  const goals = db.prepare(`
    SELECT id, steps, exercise_minutes AS exerciseMinutes,
           water_ml AS waterMl, sleep_hours AS sleepHours,
           created_at AS createdAt, updated_at AS updatedAt
    FROM fitness_goals
    WHERE user_id = ?
  `).get(userId);
  return goals || { id: null, steps: null, exerciseMinutes: null, waterMl: null, sleepHours: null };
}

function goalValues(body) {
  return {
    steps: numberValue(body.steps, 'Steps goal', 1, 100000, true),
    exerciseMinutes: numberValue(body.exerciseMinutes, 'Exercise goal', 1, 1440, true),
    waterMl: numberValue(body.waterMl, 'Water goal', 1, 20000, true),
    sleepHours: numberValue(body.sleepHours, 'Sleep goal', 0.1, 24, false),
  };
}

router.get('/goals', (req, res) => {
  res.json(getGoals(req.app.locals.db, req.userId));
});

router.put('/goals', (req, res) => {
  const goals = goalValues(requireBody(req.body));
  const db = req.app.locals.db;
  db.prepare(`
    INSERT INTO fitness_goals (user_id, steps, exercise_minutes, water_ml, sleep_hours)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      steps = excluded.steps,
      exercise_minutes = excluded.exercise_minutes,
      water_ml = excluded.water_ml,
      sleep_hours = excluded.sleep_hours,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  `).run(req.userId, goals.steps, goals.exerciseMinutes, goals.waterMl, goals.sleepHours);
  res.json(getGoals(db, req.userId));
});

router.delete('/goals', (req, res) => {
  const result = req.app.locals.db.prepare('DELETE FROM fitness_goals WHERE user_id = ?').run(req.userId);
  if (!result.changes) return res.status(404).json({ message: 'Goals not found.' });
  return res.status(204).end();
});

module.exports = { getGoals, router };
