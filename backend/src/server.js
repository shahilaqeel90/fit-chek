require('dotenv').config();
const path = require('node:path');
const { createApp } = require('./app');
const { createDatabase } = require('./db/database');

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) {
  console.error('Set JWT_SECRET in backend/.env to a private value of at least 32 characters.');
  process.exit(1);
}

const databasePath = process.env.DATABASE_PATH || './data/fittrack.sqlite';
const resolvedDatabasePath = path.isAbsolute(databasePath)
  ? databasePath
  : path.resolve(__dirname, '..', databasePath);
const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const db = createDatabase(resolvedDatabasePath);
const app = createApp({ db, jwtSecret, corsOrigins });
const port = Number(process.env.PORT || 5000);
const server = app.listen(port, () => {
  console.log(`FitTrack API listening on http://localhost:${port}`);
  console.log(`SQLite database: ${resolvedDatabasePath}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.on('error', (error) => {
  console.error('Failed to start FitTrack API:', error);
  db.close();
  process.exit(1);
});
