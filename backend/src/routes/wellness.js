const express = require('express');
const {
  httpError,
  notFutureDate,
  numberValue,
  recordId,
  requireBody,
  validateRange,
} = require('../utils/validation');
const { requireOwnedRecord } = require('../utils/records');

const router = express.Router();

function listWater(db, userId, query = {}) {
  const clauses = ['user_id = ?'];
  const values = [userId];
  if (query.date) {
    clauses.push('date = ?');
    values.push(notFutureDate(query.date));
  }
  const range = validateRange(query.from, query.to);
  if (range.from) {
    clauses.push('date >= ?');
    values.push(range.from);
  }
  if (range.to) {
    clauses.push('date <= ?');
    values.push(range.to);
  }
  const records = db.prepare(`
    SELECT id, amount_ml AS amountMl, date, created_at AS time,
           created_at AS createdAt, updated_at AS updatedAt
    FROM water_records
    WHERE ${clauses.join(' AND ')}
    ORDER BY date DESC, id DESC
  `).all(...values);
  return { records, totalMl: records.reduce((sum, record) => sum + record.amountMl, 0) };
}

function listSleep(db, userId, query = {}) {
  const clauses = ['user_id = ?'];
  const values = [userId];
  if (query.date) {
    clauses.push('date = ?');
    values.push(notFutureDate(query.date));
  }
  if (query.days !== undefined) {
    const days = numberValue(query.days, 'Days', 1, 365, true);
    const end = query.to ? notFutureDate(query.to, 'To date') : new Date().toISOString().slice(0, 10);
    const start = new Date(`${end}T00:00:00.000Z`);
    start.setUTCDate(start.getUTCDate() - days + 1);
    clauses.push('date >= ?');
    values.push(start.toISOString().slice(0, 10));
    clauses.push('date <= ?');
    values.push(end);
  } else {
    const range = validateRange(query.from, query.to);
    if (range.from) {
      clauses.push('date >= ?');
      values.push(range.from);
    }
    if (range.to) {
      clauses.push('date <= ?');
      values.push(range.to);
    }
  }
  const records = db.prepare(`
    SELECT id, duration_hours AS durationHours, date,
           created_at AS createdAt, updated_at AS updatedAt
    FROM sleep_records
    WHERE ${clauses.join(' AND ')}
    ORDER BY date DESC, id DESC
  `).all(...values);
  const averageHours = records.length
    ? Number((records.reduce((sum, record) => sum + record.durationHours, 0) / records.length).toFixed(2))
    : null;
  return { records, averageHours };
}

function validateWater(body, existing) {
  const amountMl = body.amountMl === undefined
    ? existing?.amount_ml
    : numberValue(body.amountMl, 'Amount', 1, 10000, true);
  const date = body.date === undefined ? existing?.date : notFutureDate(body.date);
  if (!amountMl || !date) throw httpError(400, 'amountMl and date are required.');
  return { amountMl, date };
}

function validateSleep(body, existing) {
  const durationHours = body.durationHours === undefined
    ? existing?.duration_hours
    : numberValue(body.durationHours, 'Sleep duration', 0.1, 24, false);
  const date = body.date === undefined ? existing?.date : notFutureDate(body.date);
  if (!durationHours || !date) throw httpError(400, 'durationHours and date are required.');
  return { durationHours, date };
}

router.get('/water', (req, res) => {
  res.json(listWater(req.app.locals.db, req.userId, req.query));
});

router.post('/water', (req, res) => {
  const water = validateWater(requireBody(req.body));
  const db = req.app.locals.db;
  const result = db.prepare('INSERT INTO water_records (user_id, amount_ml, date) VALUES (?, ?, ?)')
    .run(req.userId, water.amountMl, water.date);
  res.status(201).json(listWater(db, req.userId, { date: water.date }).records
    .find((item) => item.id === Number(result.lastInsertRowid)));
});

router.put('/water/:id', (req, res) => {
  const id = recordId(req.params.id);
  const db = req.app.locals.db;
  requireOwnedRecord(db, 'water_records', id, req.userId);
  const existing = db.prepare('SELECT * FROM water_records WHERE id = ? AND user_id = ?').get(id, req.userId);
  const water = validateWater(requireBody(req.body), existing);
  db.prepare(`
    UPDATE water_records
    SET amount_ml = ?, date = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ? AND user_id = ?
  `).run(water.amountMl, water.date, id, req.userId);
  res.json(listWater(db, req.userId, { date: water.date }).records.find((item) => item.id === id));
});

router.delete('/water/:id', (req, res) => {
  const id = recordId(req.params.id);
  const db = req.app.locals.db;
  requireOwnedRecord(db, 'water_records', id, req.userId);
  db.prepare('DELETE FROM water_records WHERE id = ? AND user_id = ?').run(id, req.userId);
  res.status(204).end();
});

router.get('/sleep', (req, res) => {
  res.json(listSleep(req.app.locals.db, req.userId, req.query));
});

router.post('/sleep', (req, res) => {
  const sleep = validateSleep(requireBody(req.body));
  const db = req.app.locals.db;
  db.prepare(`
    INSERT INTO sleep_records (user_id, duration_hours, date)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id, date) DO UPDATE SET
      duration_hours = excluded.duration_hours,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  `).run(req.userId, sleep.durationHours, sleep.date);
  res.status(201).json(listSleep(db, req.userId, { date: sleep.date }).records[0]);
});

router.put('/sleep/:id', (req, res) => {
  const id = recordId(req.params.id);
  const db = req.app.locals.db;
  requireOwnedRecord(db, 'sleep_records', id, req.userId);
  const existing = db.prepare('SELECT * FROM sleep_records WHERE id = ? AND user_id = ?').get(id, req.userId);
  const sleep = validateSleep(requireBody(req.body), existing);
  const duplicate = db.prepare('SELECT id FROM sleep_records WHERE user_id = ? AND date = ? AND id != ?')
    .get(req.userId, sleep.date, id);
  if (duplicate) throw httpError(409, 'A sleep record already exists for this date.');
  db.prepare(`
    UPDATE sleep_records
    SET duration_hours = ?, date = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ? AND user_id = ?
  `).run(sleep.durationHours, sleep.date, id, req.userId);
  res.json(listSleep(db, req.userId, { date: sleep.date }).records.find((item) => item.id === id));
});

router.delete('/sleep/:id', (req, res) => {
  const id = recordId(req.params.id);
  const db = req.app.locals.db;
  requireOwnedRecord(db, 'sleep_records', id, req.userId);
  db.prepare('DELETE FROM sleep_records WHERE id = ? AND user_id = ?').run(id, req.userId);
  res.status(204).end();
});

module.exports = { listSleep, listWater, router };
