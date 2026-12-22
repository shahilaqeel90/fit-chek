# FitTrack

## Quick start (easiest)

Windows: double-click `start.bat` in the project folder.
Mac/Linux: run `bash start.sh`.

It installs packages, builds the frontend and starts everything on one address: **http://localhost:5000**. Keep that window open while using the app. No second terminal is needed.

(For development with live reload you can still run `npm start` in `backend` and `npm run dev` in `frontend`, then open http://localhost:5173; the frontend forwards `/api` to the backend automatically.)

## Backend details

Express API for the existing FitTrack React frontend. Records are stored in SQLite at `data/fittrack.sqlite` by default.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Install and run

From the project directory:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `.env` and set `JWT_SECRET` to a private random value with at least 32 characters. Keep `.env` private.

Start the API:

```powershell
npm start
```

The API listens on `http://localhost:5000`. The database and tables are created automatically when the server starts. To use another database location, set `DATABASE_PATH` in `.env`; relative paths are resolved from the `backend` directory.

In another terminal, run the existing frontend:

```powershell
cd frontend
npm install
npm run dev
```

The frontend defaults to `http://localhost:5000/api`. Set `VITE_API_URL` in the frontend environment if the API runs at another URL. Set `CORS_ORIGIN` to the frontend origin if it differs from `http://localhost:5173`.

## API overview

All paths below are under `/api`. Except for registration, login and health, requests require `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Health check |
| POST | `/auth/register` | Register `{ name, email, password }` |
| POST | `/auth/login` | Login `{ email, password }` |
| GET, POST | `/activities` | List by optional `date`, `from`, `to`, `type`; create |
| PUT, DELETE | `/activities/:id` | Update or delete an owned activity |
| GET, POST | `/exercises` | List or create exercise records |
| PUT, DELETE | `/exercises/:id` | Update or delete an owned exercise |
| GET, POST | `/water` | List (optional `date`, `from`, `to`) or add water |
| PUT, DELETE | `/water/:id` | Update or delete an owned water record |
| GET, POST | `/sleep` | List (optional `days`, `date`, `from`, `to`) or save sleep |
| PUT, DELETE | `/sleep/:id` | Update or delete an owned sleep record |
| GET, PUT, DELETE | `/goals` | Read, save or remove the current user's daily goals |
| GET | `/dashboard?date=YYYY-MM-DD` | Daily dashboard totals and goal completion |
| GET | `/progress/weekly?to=YYYY-MM-DD` | Seven-day values ending on the supplied local date (optional) |
| GET | `/history?from=&to=&type=` | Filtered activity history |
| GET, PUT, DELETE | `/profile` | Read, update or delete the current user's profile and records |

Dates use `YYYY-MM-DD`. Successful list requests return a `records` array; water also returns `totalMl`, and sleep also returns `averageHours`. Errors are JSON objects with a `message`.

## Tests

```powershell
npm test
```

The integration test runs against a temporary SQLite database and checks registration, login, protected access, CRUD routes, filtering, user data isolation, CORS and persistence after reopening the database.

## Troubleshooting

- "Unable to reach the FitTrack API": start the backend first (`npm start` inside `backend`) and check that `http://localhost:5000/api/health` returns `{"status":"ok"}`.
- The API now accepts the frontend from `localhost`, `127.0.0.1` and local network addresses (for example the Vite "Network" URL). For any other origin, add it to `CORS_ORIGIN` in `backend/.env`.
- If port 5000 is already used, change `PORT` in `backend/.env` and set `VITE_API_URL=http://localhost:<port>/api` for the frontend.
- If you see login errors after resetting the database, the app now clears the old session automatically; just log in or register again.
