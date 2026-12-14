const express = require('express');
const { listActivities } = require('./activities');

const router = express.Router();

router.get('/history', (req, res) => {
  res.json({ records: listActivities(req.app.locals.db, req.userId, req.query) });
});

module.exports = { router };
