export const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export const COMPLAINT_CATEGORIES = [
  'Water Supply',
  'Road Maintenance',
  'Electricity',
  'Sanitation',
  'Drainage',
  'Street Lights',
  'Healthcare',
  'Education',
  'Public Property',
  'Other',
];

export const COMPLAINT_WORKFLOW_STEPS = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
];

export const OFFICIAL_ROLES = ['sarpanch', 'gramsevak', 'admin'];

export const getStoredToken = () => localStorage.getItem('token');

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setStoredAuth = (token, user) => {
  if (token) localStorage.setItem('token', token);
  if (user) localStorage.setItem('user', JSON.stringify(user));
  window.dispatchEvent(new Event('gramconnect-auth-changed'));
};

export const clearStoredAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.dispatchEvent(new Event('gramconnect-auth-changed'));
};

export const isOfficialUser = (user) =>
  Boolean(user && OFFICIAL_ROLES.includes(user.role));

export const getAuthHeaders = (extra = {}) => {
  const token = getStoredToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
};

export const resolveImageUrl = (imagePath) => {
  if (!imagePath) return '';
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  return `${API_BASE_URL}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
};

export const verifySession = async () => {
  const token = getStoredToken();
  if (!token) {
    return { status: 'unauthenticated', user: null };
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: getAuthHeaders(),
    });
    if (res.status === 401 || res.status === 403 || res.status === 404) {
      clearStoredAuth();
      return { status: 'unauthorized', user: null };
    }
    if (res.ok) {
      const data = await res.json();
      if (data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
        return { status: 'valid', user: data.user };
      }
    }
  } catch {
    const cached = getStoredUser();
    if (cached) return { status: 'offline', user: cached };
  }
  const cached = getStoredUser();
  return cached ? { status: 'valid', user: cached } : { status: 'unauthorized', user: null };
};

export const fetchCurrentUser = async () => {
  const result = await verifySession();
  return result.user;
};
