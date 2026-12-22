const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const cors = require('cors');
const { createAuthMiddleware } = require('./middleware/auth');
const { router: authRouter } = require('./routes/auth');
const { router: activitiesRouter } = require('./routes/activities');
const { router: exercisesRouter } = require('./routes/exercises');
const { router: wellnessRouter } = require('./routes/wellness');
const { router: goalsRouter } = require('./routes/goals');
const { router: profileRouter } = require('./routes/profile');
const { router: dashboardRouter } = require('./routes/dashboard');
const { router: progressRouter } = require('./routes/progress');
const { router: historyRouter } = require('./routes/history');

const localOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/;

function corsOriginCheck(allowedOrigins) {
  return (origin, callback) => {
    const allowed = !origin
      || allowedOrigins.includes('*')
      || allowedOrigins.includes(origin)
      || localOriginPattern.test(origin);
    callback(null, allowed);
  };
}

function createApp({ db, jwtSecret, corsOrigins = ['http://localhost:5173'] }) {
  if (!db) throw new Error('A SQLite database connection is required.');
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters.');
  }

  const app = express();
  app.locals.db = db;
  app.locals.jwtSecret = jwtSecret;
  app.use(cors({ origin: corsOriginCheck(corsOrigins) }));
  app.use(express.json({ limit: '1mb' }));
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRouter);

  const authenticate = createAuthMiddleware(jwtSecret);
  app.use('/api', authenticate);
  app.use('/api', activitiesRouter);
  app.use('/api', exercisesRouter);
  app.use('/api', wellnessRouter);
  app.use('/api', goalsRouter);
  app.use('/api', profileRouter);
  app.use('/api', dashboardRouter);
  app.use('/api', progressRouter);
  app.use('/api', historyRouter);

  app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found.' }));

  // Serve the built React app (frontend/dist) from the same port, so no CORS or host issues.
  const distPath = path.resolve(__dirname, '..', '..', 'frontend', 'dist');
  if (fs.existsSync(path.join(distPath, 'index.html'))) {
    app.use(express.static(distPath));
    app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.status) return res.status(error.status).json({ message: error.message });
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ message: 'That email address is already registered.' });
    }
    if (error.code && error.code.startsWith('SQLITE_CONSTRAINT')) {
      return res.status(400).json({ message: 'The submitted data violates a database constraint.' });
    }
    if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
      return res.status(400).json({ message: 'Request body must contain valid JSON.' });
    }
    console.error('Unhandled API error:', error);
    return res.status(500).json({ message: 'An unexpected server error occurred.' });
  });

  return app;
}

module.exports = { createApp };
