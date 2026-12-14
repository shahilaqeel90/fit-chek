const express = require('express');
const { httpError, optionalNullableNumber, requireBody, requiredText } = require('../utils/validation');
const { publicUser } = require('./auth');

const router = express.Router();

function getUser(db, userId) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
}

router.get('/profile', (req, res) => {
  const user = getUser(req.app.locals.db, req.userId);
  if (!user) throw httpError(404, 'User not found.');
  res.json(publicUser(user));
});

router.put('/profile', (req, res) => {
  const body = requireBody(req.body);
  const db = req.app.locals.db;
  const existing = getUser(db, req.userId);
  if (!existing) throw httpError(404, 'User not found.');
  const name = body.name === undefined ? existing.name : requiredText(body.name, 'Name', 2, 80);
  const email = body.email === undefined
    ? existing.email
    : requiredText(body.email, 'Email', 3, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw httpError(400, 'Please enter a valid email address.');
  }
  const heightCm = body.heightCm === undefined
    ? existing.height_cm
    : optionalNullableNumber(body.heightCm, 'Height', 1, 300);
  const weightKg = body.weightKg === undefined
    ? existing.weight_kg
    : optionalNullableNumber(body.weightKg, 'Weight', 1, 700);
  db.prepare(`
    UPDATE users
    SET name = ?, email = ?, height_cm = ?, weight_kg = ?,
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ?
  `).run(name, email, heightCm, weightKg, req.userId);
  res.json({ user: publicUser(getUser(db, req.userId)) });
});

router.delete('/profile', (req, res) => {
  const result = req.app.locals.db.prepare('DELETE FROM users WHERE id = ?').run(req.userId);
  if (!result.changes) throw httpError(404, 'User not found.');
  res.status(204).end();
});

module.exports = { router };
