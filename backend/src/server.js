const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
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
  console.log(`FitTrack is running. Open http://localhost:${port} in your browser.`);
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
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${port} is already in use. Close the other FitTrack window, or change PORT in backend/.env.`);
  } else {
    console.error('Failed to start FitTrack API:', error);
  }
  db.close();
  process.exit(1);
});
