const express = require('express');
const {
  httpError,
  notFutureDate,
  numberValue,
  optionalText,
  recordId,
  requireBody,
  requiredText,
} = require('../utils/validation');
const { requireOwnedRecord } = require('../utils/records');

const router = express.Router();

function exerciseValues(body, existing) {
  const name = body.name === undefined
    ? existing?.name
    : requiredText(body.name, 'Exercise name', 2, 80);
  const durationMinutes = body.durationMinutes === undefined
    ? existing?.duration_minutes
    : numberValue(body.durationMinutes, 'Duration', 1, 1440, true);
  const date = body.date === undefined ? existing?.date : notFutureDate(body.date);
  const notes = body.notes === undefined
    ? (existing?.notes ?? '')
    : optionalText(body.notes, 'Notes', 300);
  if (!name || !durationMinutes || !date) {
    throw httpError(400, 'Exercise name, durationMinutes and date are required.');
  }
  return { name, durationMinutes, date, notes };
}

function listExercises(db, userId, query = {}) {
  const clauses = ['user_id = ?'];
  const values = [userId];
  if (query.date) {
    clauses.push('date = ?');
    values.push(notFutureDate(query.date));
  }
  if (query.from || query.to) {
    const from = query.from ? notFutureDate(query.from, 'From date') : null;
    const to = query.to ? notFutureDate(query.to, 'To date') : null;
    if (from && to && from > to) throw httpError(400, 'From date must be on or before to date.');
    if (from) {
      clauses.push('date >= ?');
      values.push(from);
    }
    if (to) {
      clauses.push('date <= ?');
      values.push(to);
    }
  }
  return db.prepare(`
    SELECT id, name, duration_minutes AS durationMinutes, date, notes,
           created_at AS createdAt, updated_at AS updatedAt
    FROM exercises
    WHERE ${clauses.join(' AND ')}
    ORDER BY date DESC, id DESC
  `).all(...values);
}

router.get('/exercises', (req, res) => {
  res.json({ records: listExercises(req.app.locals.db, req.userId, req.query) });
});

router.post('/exercises', (req, res) => {
  const exercise = exerciseValues(requireBody(req.body));
  const db = req.app.locals.db;
  const result = db.prepare(`
    INSERT INTO exercises (user_id, name, duration_minutes, date, notes)
    VALUES (?, ?, ?, ?, ?)
  `).run(req.userId, exercise.name, exercise.durationMinutes, exercise.date, exercise.notes);
  res.status(201).json(listExercises(db, req.userId, { date: exercise.date })
    .find((item) => item.id === Number(result.lastInsertRowid)));
});

router.put('/exercises/:id', (req, res) => {
  const id = recordId(req.params.id);
  const db = req.app.locals.db;
  requireOwnedRecord(db, 'exercises', id, req.userId);
  const existing = db.prepare('SELECT * FROM exercises WHERE id = ? AND user_id = ?').get(id, req.userId);
  const exercise = exerciseValues(requireBody(req.body), existing);
  db.prepare(`
    UPDATE exercises
    SET name = ?, duration_minutes = ?, date = ?, notes = ?,
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ? AND user_id = ?
  `).run(exercise.name, exercise.durationMinutes, exercise.date, exercise.notes, id, req.userId);
  res.json(listExercises(db, req.userId, { date: exercise.date }).find((item) => item.id === id));
});

router.delete('/exercises/:id', (req, res) => {
  const id = recordId(req.params.id);
  const db = req.app.locals.db;
  requireOwnedRecord(db, 'exercises', id, req.userId);
  db.prepare('DELETE FROM exercises WHERE id = ? AND user_id = ?').run(id, req.userId);
  res.status(204).end();
});

module.exports = { router };
