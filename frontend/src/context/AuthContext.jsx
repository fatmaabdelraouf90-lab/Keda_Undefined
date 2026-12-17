import { createContext, useContext, useMemo, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

function storedUser() {
  try {
    return JSON.parse(localStorage.getItem('medicare_user')) || null;
  } catch {
    return null;
  }
}

function saveSession(token, user) {
  localStorage.setItem('medicare_token', token);
  localStorage.setItem('medicare_user', JSON.stringify(user));
}

function errorMessage(error, fallback) {
  if (error.response?.data?.message) return error.response.data.message;
  if (!error.response) return 'Cannot reach the server. Make sure the backend is running.';
  return fallback;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(storedUser);

  const login = async ({ email, password }) => {
    try {
      const res = await api.post('/auth/login', { email: email.trim(), password });
      const { token, user: loggedUser } = res.data.data;
      saveSession(token, loggedUser);
      setUser(loggedUser);
      return loggedUser;
    } catch (error) {
      throw new Error(errorMessage(error, 'Login failed. Please try again.'));
    }
  };

  const register = async (form) => {
    try {
      const res = await api.post('/auth/register', {
        ...form,
        email: form.email.trim().toLowerCase(),
      });
      const data = res.data.data;
      if (data?.token) {
        saveSession(data.token, data.user);
        setUser(data.user);
        return data.user;
      }
      return await login({ email: form.email, password: form.password });
    } catch (error) {
      throw new Error(errorMessage(error, 'Registration failed. Please try again.'));
    }
  };

  const logout = () => {
    localStorage.removeItem('medicare_user');
    localStorage.removeItem('medicare_token');
    setUser(null);
  };
    const updateUser = (changes) => {
    setUser((prev) => {
      const next = { ...prev, ...changes };
      localStorage.setItem('medicare_user', JSON.stringify(next));
      return next;
    });
  };

    const value = useMemo(
    () => ({ user, isAuthenticated: !!user, login, register, logout, updateUser }),
    [user]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}