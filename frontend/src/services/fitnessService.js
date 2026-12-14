import api from './api.js';

export async function getDashboard(date) {
  const response = await api.get('/dashboard', { params: { date } });
  return response.data;
}

export async function getActivities(params = {}) {
  const response = await api.get('/activities', { params });
  return response.data;
}

export async function createActivity(activity) {
  const response = await api.post('/activities', activity);
  return response.data;
}

export async function updateActivity(id, activity) {
  const response = await api.put(`/activities/${id}`, activity);
  return response.data;
}

export async function deleteActivity(id) {
  const response = await api.delete(`/activities/${id}`);
  return response.data;
}

export async function getExercises(params = {}) {
  const response = await api.get('/exercises', { params });
  return response.data;
}

export async function createExercise(exercise) {
  const response = await api.post('/exercises', exercise);
  return response.data;
}

export async function updateExercise(id, exercise) {
  const response = await api.put(`/exercises/${id}`, exercise);
  return response.data;
}

export async function deleteExercise(id) {
  const response = await api.delete(`/exercises/${id}`);
  return response.data;
}

export async function getWater(params = {}) {
  const response = await api.get('/water', { params });
  return response.data;
}

export async function addWaterRecord(record) {
  const response = await api.post('/water', record);
  return response.data;
}

export async function updateWaterRecord(id, record) {
  const response = await api.put(`/water/${id}`, record);
  return response.data;
}

export async function deleteWaterRecord(id) {
  const response = await api.delete(`/water/${id}`);
  return response.data;
}

export async function getSleep(params = {}) {
  const response = await api.get('/sleep', { params });
  return response.data;
}

export async function addSleepRecord(record) {
  const response = await api.post('/sleep', record);
  return response.data;
}

export async function updateSleepRecord(id, record) {
  const response = await api.put(`/sleep/${id}`, record);
  return response.data;
}

export async function deleteSleepRecord(id) {
  const response = await api.delete(`/sleep/${id}`);
  return response.data;
}

export async function getGoals() {
  const response = await api.get('/goals');
  return response.data;
}

export async function saveGoals(goals) {
  const response = await api.put('/goals', goals);
  return response.data;
}

export async function deleteGoals() {
  const response = await api.delete('/goals');
  return response.data;
}

export async function getWeeklyProgress(to) {
  const response = await api.get('/progress/weekly', { params: to ? { to } : {} });
  return response.data;
}

export async function getActivityHistory(params = {}) {
  const response = await api.get('/history', { params });
  return response.data;
}

export async function getProfile() {
  const response = await api.get('/profile');
  return response.data;
}

export async function updateProfile(profile) {
  const response = await api.put('/profile', profile);
  return response.data;
}

export async function deleteProfile() {
  const response = await api.delete('/profile');
  return response.data;
}
