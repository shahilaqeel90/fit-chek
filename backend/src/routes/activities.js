const express = require('express');
const {
  httpError,
  notFutureDate,
  numberValue,
  optionalText,
  recordId,
  requireBody,
  requiredText,
  validateRange,
} = require('../utils/validation');
const { requireOwnedRecord } = require('../utils/records');

const router = express.Router();
const allowedTypes = new Set(['walking', 'running', 'cycling', 'other']);

function activityValues(body, existing) {
  const type = body.type === undefined ? existing?.type : requiredText(body.type, 'Activity type', 1, 20).toLowerCase();
  if (!allowedTypes.has(type)) {
    throw httpError(400, 'Activity type must be walking, running, cycling or other.');
  }
  const durationMinutes = body.durationMinutes === undefined
    ? existing?.duration_minutes
    : numberValue(body.durationMinutes, 'Duration', 1, 1440, true);
  const steps = body.steps === undefined
    ? (existing?.steps ?? 0)
    : numberValue(body.steps, 'Steps', 0, 200000, true);
  const date = body.date === undefined ? existing?.date : notFutureDate(body.date);
  if (!durationMinutes || !date) {
    throw httpError(400, 'Activity type, durationMinutes and date are required.');
  }
  return { type, durationMinutes, steps, date };
}

function listActivities(db, userId, filters = {}) {
  const clauses = ['user_id = ?'];
  const values = [userId];
  if (filters.date) {
    clauses.push('date = ?');
    values.push(notFutureDate(filters.date));
  }
  const range = validateRange(filters.from, filters.to);
  if (range.from) {
    clauses.push('date >= ?');
    values.push(range.from);
  }
  if (range.to) {
    clauses.push('date <= ?');
    values.push(range.to);
  }
  if (filters.type) {
    const type = optionalText(filters.type, 'Activity type', 20).toLowerCase();
    if (!allowedTypes.has(type)) {
      throw httpError(400, 'Activity type must be walking, running, cycling or other.');
    }
    clauses.push('type = ?');
    values.push(type);
  }
  const records = db.prepare(`
    SELECT id, type, duration_minutes AS durationMinutes, steps, date,
           created_at AS createdAt, updated_at AS updatedAt
    FROM activities
    WHERE ${clauses.join(' AND ')}
    ORDER BY date DESC, id DESC
  `).all(...values);
  return records;
}

router.get('/activities', (req, res) => {
  const records = listActivities(req.app.locals.db, req.userId, req.query);
  res.json({ records });
});

router.post('/activities', (req, res) => {
  const body = requireBody(req.body);
  const activity = activityValues(body);
  const result = req.app.locals.db.prepare(`
    INSERT INTO activities (user_id, type, duration_minutes, steps, date)
    VALUES (?, ?, ?, ?, ?)
  `).run(req.userId, activity.type, activity.durationMinutes, activity.steps, activity.date);
  const record = listActivities(req.app.locals.db, req.userId, { date: activity.date })
    .find((item) => item.id === Number(result.lastInsertRowid));
  res.status(201).json(record);
});

router.put('/activities/:id', (req, res) => {
  const id = recordId(req.params.id);
  const db = req.app.locals.db;
  requireOwnedRecord(db, 'activities', id, req.userId);
  const body = requireBody(req.body);
  const existing = db.prepare('SELECT * FROM activities WHERE id = ? AND user_id = ?').get(id, req.userId);
  const activity = activityValues(body, existing);
  db.prepare(`
    UPDATE activities
    SET type = ?, duration_minutes = ?, steps = ?, date = ?,
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ? AND user_id = ?
  `).run(activity.type, activity.durationMinutes, activity.steps, activity.date, id, req.userId);
  res.json(listActivities(db, req.userId, { date: activity.date }).find((item) => item.id === id));
});

router.delete('/activities/:id', (req, res) => {
  const id = recordId(req.params.id);
  const db = req.app.locals.db;
  requireOwnedRecord(db, 'activities', id, req.userId);
  db.prepare('DELETE FROM activities WHERE id = ? AND user_id = ?').run(id, req.userId);
  res.status(204).end();
});

module.exports = { listActivities, router };
