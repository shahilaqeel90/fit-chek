const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { httpError, passwordValue, requiredText, requireBody } = require('../utils/validation');

const router = express.Router();

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    heightCm: user.height_cm,
    weightKg: user.weight_kg,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

function createToken(userId, secret) {
  return jwt.sign({ sub: String(userId) }, secret, { expiresIn: '7d' });
}

router.post('/register', async (req, res) => {
  const body = requireBody(req.body);
  const name = requiredText(body.name, 'Name', 2, 80);
  const email = requiredText(body.email, 'Email', 3, 254).toLowerCase();
  const password = passwordValue(body.password);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw httpError(400, 'Please enter a valid email address.');
  }

  const db = req.app.locals.db;
  const passwordHash = await bcrypt.hash(password, 12);
  const result = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run(name, email, passwordHash);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  const token = createToken(user.id, req.app.locals.jwtSecret);
  res.status(201).json({ token, user: publicUser(user) });
});

router.post('/login', async (req, res) => {
  const body = requireBody(req.body);
  const email = requiredText(body.email, 'Email', 3, 254).toLowerCase();
  const password = passwordValue(body.password);
  const db = req.app.locals.db;
  const user = db.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(email);

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw httpError(401, 'Email or password is incorrect.');
  }

  res.json({ token: createToken(user.id, req.app.locals.jwtSecret), user: publicUser(user) });
});

module.exports = { publicUser, router };
