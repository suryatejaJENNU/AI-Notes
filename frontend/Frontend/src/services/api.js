import axios from 'axios';

/**
 * Axios instance
 * Base URL points to backend API
 */
const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * REQUEST INTERCEPTOR
 * Automatically attach JWT token if available
 */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * RESPONSE INTERCEPTOR
 * Handle global auth errors (401 / 403)
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // If token is invalid or expired
    if (error.response && error.response.status === 401) {
      console.warn('⚠️ Unauthorized - clearing session');

      localStorage.removeItem('token');
      localStorage.removeItem('user');

      // Optional: redirect to login page
      // window.location.href = '/';
    }

    return Promise.reject(error);
  }
);

export default api;
