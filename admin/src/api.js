export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/+$/, '');

export const apiUrl = (path) => `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;

export const adminAuthHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem('admin-token') || ''}`,
});
