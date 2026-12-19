async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await res.json()
    : null;

  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

export function fetchSession() {
  return apiFetch('/api/auth/me');
}

export function registerUser(payload) {
  return apiFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload) {
  return apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginAdmin(payload) {
  return apiFetch('/api/auth/admin-login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutSession() {
  return apiFetch('/api/auth/logout', { method: 'POST' });
}

export function submitAssessment(payload) {
  return apiFetch('/api/assessments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchMyAssessments() {
  return apiFetch('/api/assessments/mine');
}

export function fetchAdminUsers({ status = 'all', q = '' } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (q) params.set('q', q);
  return apiFetch(`/api/admin/users?${params.toString()}`);
}

export function approveUser(id) {
  return apiFetch(`/api/admin/users/${id}/approve`, { method: 'POST' });
}

export function rejectUser(id, reason) {
  return apiFetch(`/api/admin/users/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export function deleteUser(id) {
  return apiFetch(`/api/admin/users/${id}`, { method: 'DELETE' });
}

export function fetchAdminAssessments({ userId = null, q = '' } = {}) {
  const params = new URLSearchParams();
  if (userId) params.set('userId', String(userId));
  if (q) params.set('q', q);
  return apiFetch(`/api/admin/assessments?${params.toString()}`);
}

export function fetchUserAssessments(userId) {
  return apiFetch(`/api/admin/users/${userId}/assessments`);
}

export function deleteAdminAssessment(id) {
  return apiFetch(`/api/admin/assessments/${id}`, { method: 'DELETE' });
}
