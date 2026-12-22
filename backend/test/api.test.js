const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { createApp } = require('../src/app');
const { createDatabase } = require('../src/db/database');

const jwtSecret = 'test-secret-with-more-than-thirty-two-characters';

test('FitTrack API persists records and isolates users across all endpoints', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'fittrack-test-'));
  const databasePath = path.join(directory, 'test.sqlite');
  let db = createDatabase(databasePath);
  const app = createApp({ db, jwtSecret, corsOrigins: ['http://localhost:5173'] });
  const server = await new Promise((resolve) => {
    const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  async function request(route, { method = 'GET', token, body, origin } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (origin) headers.Origin = origin;
    const response = await fetch(`${baseUrl}${route}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { response, data: text ? JSON.parse(text) : null };
  }

  try {
    const health = await request('/health', { origin: 'http://localhost:5173' });
    assert.equal(health.response.status, 200);
    assert.equal(health.data.status, 'ok');
    assert.equal(health.response.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    const loopback = await request('/health', { origin: 'http://127.0.0.1:5173' });
    assert.equal(loopback.response.headers.get('access-control-allow-origin'), 'http://127.0.0.1:5173');
    const stranger = await request('/health', { origin: 'https://example.com' });
    assert.equal(stranger.response.headers.get('access-control-allow-origin'), null);
    assert.equal((await request('/dashboard')).response.status, 401);
    assert.equal((await request('/auth/register', {
      method: 'POST',
      body: { name: 'Invalid', email: 'invalid@example.com', password: 'short' },
    })).response.status, 400);

    const firstRegistration = await request('/auth/register', {
      method: 'POST',
      body: { name: 'Akil User', email: 'akil@example.com', password: 'password-123' },
    });
    assert.equal(firstRegistration.response.status, 201);
    assert.ok(firstRegistration.data.token);
    assert.equal(firstRegistration.data.user.email, 'akil@example.com');
    assert.equal(Object.hasOwn(firstRegistration.data.user, 'password_hash'), false);
    const firstToken = firstRegistration.data.token;

    const secondRegistration = await request('/auth/register', {
      method: 'POST',
      body: { name: 'Other User', email: 'other@example.com', password: 'password-456' },
    });
    assert.equal(secondRegistration.response.status, 201);
    const secondToken = secondRegistration.data.token;
    assert.equal((await request('/auth/register', {
      method: 'POST',
      body: { name: 'Duplicate User', email: 'AKIL@example.com', password: 'password-123' },
    })).response.status, 409);

    const login = await request('/auth/login', {
      method: 'POST',
      body: { email: 'akil@example.com', password: 'password-123' },
    });
    assert.equal(login.response.status, 200);
    assert.ok(login.data.token);
    assert.equal((await request('/auth/login', {
      method: 'POST',
      body: { email: 'akil@example.com', password: 'wrong-password' },
    })).response.status, 401);

    const today = new Date().toISOString().slice(0, 10);
    const tomorrowDate = new Date();
    tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
    const tomorrow = tomorrowDate.toISOString().slice(0, 10);
    const yesterdayDate = new Date();
    yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
    const yesterday = yesterdayDate.toISOString().slice(0, 10);
    const activity = await request('/activities', {
      method: 'POST',
      token: firstToken,
      body: { type: 'walking', durationMinutes: 30, steps: 4200, date: today },
    });
    assert.equal(activity.response.status, 201);
    const activityId = activity.data.id;
    assert.equal((await request('/activities?date=not-a-date', { token: firstToken })).response.status, 400);
    const activityEdit = await request(`/activities/${activityId}`, {
      method: 'PUT',
      token: firstToken,
      body: { type: 'running', durationMinutes: 35, steps: 5000, date: today },
    });
    assert.equal(activityEdit.response.status, 200);
    assert.equal(activityEdit.data.type, 'running');
    assert.equal((await request(`/activities/${activityId}`, { method: 'PUT', token: secondToken, body: {} })).response.status, 404);
    assert.deepEqual((await request('/activities', { token: secondToken })).data.records, []);
    assert.equal((await request(`/activities/${activityId}`, { method: 'DELETE', token: secondToken })).response.status, 404);

    const exercise = await request('/exercises', {
      method: 'POST',
      token: firstToken,
      body: { name: 'Strength training', durationMinutes: 40, date: today, notes: 'Light session' },
    });
    assert.equal(exercise.response.status, 201);
    const exerciseId = exercise.data.id;
    assert.equal((await request(`/exercises/${exerciseId}`, {
      method: 'PUT',
      token: firstToken,
      body: { name: 'Strength training', durationMinutes: 45, date: today, notes: 'Updated' },
    })).data.durationMinutes, 45);
    assert.equal((await request(`/exercises/${exerciseId}`, { method: 'DELETE', token: firstToken })).response.status, 204);
    assert.equal((await request(`/exercises/${exerciseId}`, { method: 'DELETE', token: secondToken })).response.status, 404);

    const water = await request('/water', {
      method: 'POST',
      token: firstToken,
      body: { amountMl: 350, date: today },
    });
    assert.equal(water.response.status, 201);
    assert.equal((await request(`/water/${water.data.id}`, {
      method: 'PUT',
      token: firstToken,
      body: { amountMl: 500, date: today },
    })).data.amountMl, 500);
    const waterList = await request(`/water?date=${today}`, { token: firstToken });
    assert.equal(waterList.data.totalMl, 500);
    assert.equal((await request(`/water/${water.data.id}`, { method: 'DELETE', token: secondToken })).response.status, 404);
    assert.equal((await request(`/water/${water.data.id}`, { method: 'DELETE', token: firstToken })).response.status, 204);

    const sleep = await request('/sleep', {
      method: 'POST',
      token: firstToken,
      body: { durationHours: 7.5, date: yesterday },
    });
    assert.equal(sleep.response.status, 201);
    assert.equal((await request('/sleep', {
      method: 'POST',
      token: firstToken,
      body: { durationHours: 8, date: yesterday },
    })).response.status, 201);
    const sleepList = await request('/sleep?days=30', { token: firstToken });
    assert.equal(sleepList.data.records.length, 1);
    assert.equal(sleepList.data.records[0].durationHours, 8);
    assert.equal(sleepList.data.averageHours, 8);
    assert.equal((await request(`/sleep/${sleep.data.id}`, {
      method: 'PUT',
      token: firstToken,
      body: { durationHours: 7, date: yesterday },
    })).data.durationHours, 7);
    assert.equal((await request(`/sleep/${sleep.data.id}`, { method: 'DELETE', token: secondToken })).response.status, 404);
    assert.equal((await request(`/sleep/${sleep.data.id}`, { method: 'DELETE', token: firstToken })).response.status, 204);
    const localDateSleep = await request('/sleep', {
      method: 'POST',
      token: firstToken,
      body: { durationHours: 7.25, date: tomorrow },
    });
    assert.equal(localDateSleep.response.status, 201);
    const sleepThroughLocalDate = await request(`/sleep?days=30&to=${tomorrow}`, { token: firstToken });
    assert.equal(sleepThroughLocalDate.data.records.length, 1);
    assert.equal(sleepThroughLocalDate.data.averageHours, 7.25);

    const goalPayload = { steps: 8000, exerciseMinutes: 30, waterMl: 2000, sleepHours: 8 };
    const goals = await request('/goals', { method: 'PUT', token: firstToken, body: goalPayload });
    assert.equal(goals.data.waterMl, 2000);
    assert.equal((await request('/goals', { token: secondToken })).data.waterMl, null);
    assert.equal((await request('/goals', {
      method: 'PUT',
      token: firstToken,
      body: { ...goalPayload, steps: 9000 },
    })).data.steps, 9000);
    assert.equal((await request('/goals', { method: 'DELETE', token: firstToken })).response.status, 204);

    const savedProfile = await request('/profile', {
      method: 'PUT',
      token: firstToken,
      body: { name: 'Akil Updated', email: 'akil@example.com', heightCm: 175, weightKg: 70 },
    });
    assert.equal(savedProfile.data.user.name, 'Akil Updated');
    assert.equal((await request('/profile', { token: secondToken })).data.name, 'Other User');

    const secondActivity = await request('/activities', {
      method: 'POST',
      token: firstToken,
      body: { type: 'walking', durationMinutes: 25, steps: 3000, date: yesterday },
    });
    assert.equal(secondActivity.response.status, 201);
    const filteredHistory = await request(`/history?from=${yesterday}&to=${yesterday}&type=walking`, { token: firstToken });
    assert.equal(filteredHistory.data.records.length, 1);
    assert.equal(filteredHistory.data.records[0].date, yesterday);
    assert.equal((await request('/history?from=2026-12-10&to=2026-12-01', { token: firstToken })).response.status, 400);

    const addGoal = await request('/goals', { method: 'PUT', token: firstToken, body: goalPayload });
    assert.equal(addGoal.response.status, 200);
    const todayWater = await request('/water', { method: 'POST', token: firstToken, body: { amountMl: 300, date: today } });
    assert.equal(todayWater.response.status, 201);
    const dashboard = await request(`/dashboard?date=${today}`, { token: firstToken });
    assert.equal(dashboard.data.steps, 5000);
    assert.equal(dashboard.data.exerciseMinutes, 0);
    assert.equal(dashboard.data.waterMl, 300);
    assert.equal(dashboard.data.goalCompletionPercent, 19.4);
    assert.equal((await request(`/dashboard?date=${tomorrow}`, { token: firstToken })).data.sleepHours, 7.25);

    const weekly = await request('/progress/weekly', { token: firstToken });
    assert.equal(weekly.data.days.length, 7);
    assert.equal(weekly.data.summary.totalSteps, 8000);
    assert.equal(weekly.data.summary.waterMl, 300);
    assert.equal((await request(`/progress/weekly?to=${tomorrow}`, { token: firstToken })).data.summary.averageSleepHours, 7.25);
    assert.equal((await request('/progress/weekly', { token: secondToken })).data.days.length, 0);

    assert.equal((await request(`/activities/${secondActivity.data.id}`, {
      method: 'DELETE',
      token: firstToken,
    })).response.status, 204);
    assert.equal((await request('/profile', { method: 'DELETE', token: secondToken })).response.status, 204);
    assert.equal((await request('/profile', { token: secondToken })).response.status, 401);

    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    db.close();
    db = createDatabase(databasePath);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM users').get().count, 1);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM activities').get().count, 1);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM fitness_goals WHERE user_id = 1').get().count, 1);
  } finally {
    if (server.listening) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (db.open) db.close();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
