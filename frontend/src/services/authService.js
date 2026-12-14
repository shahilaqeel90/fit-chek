import api from './api.js';

export async function registerUser(userDetails) {
  const response = await api.post('/auth/register', userDetails);
  return response.data;
}

export async function loginUser(credentials) {
  const response = await api.post('/auth/login', credentials);
  return response.data;
}
