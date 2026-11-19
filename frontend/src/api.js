const API_URL = (process.env.REACT_APP_API_URL || 'http://localhost:4000').replace(/\/+$/, '');

export const apiUrl = (path) => `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;

export const userAuthHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem('auth-token') || ''}`,
});
