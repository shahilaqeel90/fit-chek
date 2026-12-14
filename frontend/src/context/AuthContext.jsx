import { createContext, useContext, useMemo, useState } from 'react';
import { loginUser, registerUser } from '../services/authService.js';

const AuthContext = createContext(null);

function saveSession(response) {
  const token = response.token || response.accessToken;
  if (!token) {
    throw new Error('The API response did not include an authentication token.');
  }
  localStorage.setItem('fittrack_token', token);
  if (response.user) {
    localStorage.setItem('fittrack_user', JSON.stringify(response.user));
  }
  return response.user || null;
}

function readSavedUser() {
  try {
    return JSON.parse(localStorage.getItem('fittrack_user') || 'null');
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('fittrack_token'));
  const [user, setUser] = useState(readSavedUser);

  async function login(credentials) {
    const response = await loginUser(credentials);
    setUser(saveSession(response));
    setToken(response.token || response.accessToken);
  }

  async function register(details) {
    const response = await registerUser(details);
    setUser(saveSession(response));
    setToken(response.token || response.accessToken);
  }

  function logout() {
    localStorage.removeItem('fittrack_token');
    localStorage.removeItem('fittrack_user');
    setToken(null);
    setUser(null);
    window.location.hash = '/login';
  }

  function updateUser(details) {
    setUser(details);
    if (details) {
      localStorage.setItem('fittrack_user', JSON.stringify(details));
    }
  }

  const value = useMemo(
    () => ({ token, user, isAuthenticated: Boolean(token), login, register, logout, updateUser }),
    [token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return context;
}
