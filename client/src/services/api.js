const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'healgen_auth_token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage may be unavailable in private mode; the in-memory session still works.
  }
}

export function clearToken() {
  setToken('');
}

export function notifyUnauthorized() {
  window.dispatchEvent(new CustomEvent('healgen:unauthorized'));
}

async function handleResponse(response) {
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status === 401 && getToken()) {
      clearToken();
      notifyUnauthorized();
    }
    const message =
      payload?.error ||
      `Request failed with status ${response.status}. Please try again.`;
    const err = new Error(message);
    err.status = response.status;
    err.code = payload?.code;
    throw err;
  }

  return payload;
}

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const token = getToken();
  const finalHeaders = { ...headers };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;
  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: finalHeaders,
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
        ? body
        : JSON.stringify(body),
  });
  return handleResponse(res);
}

export async function getHealthStatus() {
  return request('/health');
}

// ---------------------------------------------------------------------------
// Authentication & profile
// ---------------------------------------------------------------------------
export async function registerUser(payload) {
  return request('/auth/register', { method: 'POST', body: payload });
}

export async function verifyRegistrationOtp(payload) {
  return request('/auth/register/verify', { method: 'POST', body: payload });
}

export async function loginUser(payload) {
  return request('/auth/login', { method: 'POST', body: payload });
}

export async function requestLoginOtp(payload) {
  return request('/auth/login/otp-request', { method: 'POST', body: payload });
}

export async function verifyLoginOtp(payload) {
  return request('/auth/login/otp-verify', { method: 'POST', body: payload });
}

export async function requestPasswordReset(payload) {
  return request('/auth/password-reset/request', { method: 'POST', body: payload });
}

export async function confirmPasswordReset(payload) {
  return request('/auth/password-reset/verify', { method: 'POST', body: payload });
}

export async function fetchCurrentUser() {
  return request('/auth/me');
}

export async function updateProfile(payload) {
  return request('/auth/me', { method: 'PATCH', body: payload });
}

export async function changePassword(payload) {
  return request('/auth/me/password', { method: 'POST', body: payload });
}

export async function deleteAccount() {
  return request('/auth/me', { method: 'DELETE' });
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------
export async function uploadReportFile(file) {
  const formData = new FormData();
  formData.append('report', file);
  return request('/reports/upload', { method: 'POST', body: formData });
}

export async function analyzeReviewedReport(reportText, consentConfirmed) {
  return request('/reports/analyze', {
    method: 'POST',
    body: { reportText, consentConfirmed },
  });
}

// ---------------------------------------------------------------------------
// Chat
// ---------------------------------------------------------------------------
export async function sendChatMessage(message, history = []) {
  return request('/chat', { method: 'POST', body: { message, history } });
}

export async function fetchChatHistory(limit = 100) {
  return request(`/chat/history?limit=${encodeURIComponent(limit)}`);
}

export async function clearChatHistory() {
  return request('/chat/history', { method: 'DELETE' });
}

// ---------------------------------------------------------------------------
// Doctors & Consultations
// ---------------------------------------------------------------------------
export async function fetchDoctors({ search = '', specialty = 'All' } = {}) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (specialty && specialty !== 'All') params.set('specialty', specialty);
  const query = params.toString();
  return request(`/doctors${query ? `?${query}` : ''}`);
}

export async function fetchDoctorById(id) {
  return request(`/doctors/${encodeURIComponent(id)}`);
}

async function downloadAuthenticatedFile(path, fallbackFilename = 'report.pdf') {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    let message = `Download failed (${res.status}).`;
    try {
      const errJson = await res.json();
      if (errJson?.error) message = errJson.error;
    } catch {
      // Non-JSON error
    }
    throw new Error(message);
  }

  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function requestConsultation(doctorId, reason = '') {
  return request('/consultations/request', {
    method: 'POST',
    body: { doctorId, reason },
  });
}

export async function fetchMyConsultations() {
  return request('/consultations/mine');
}

export async function fetchMyDoctorReports() {
  return request('/consultations/my-doctor-reports');
}

export async function fetchDoctorConsultations() {
  return request('/consultations/doctor/requests');
}

export async function fetchDoctorFeedback() {
  return request('/consultations/doctor/feedback');
}

export async function acceptConsultation(id) {
  return request(`/consultations/${encodeURIComponent(id)}/accept`, { method: 'POST' });
}

export async function rejectConsultation(id) {
  return request(`/consultations/${encodeURIComponent(id)}/reject`, { method: 'POST' });
}

export async function completeConsultation(id) {
  return request(`/consultations/${encodeURIComponent(id)}/complete`, { method: 'POST' });
}

export async function fetchConsultationDetails(id) {
  return request(`/consultations/${encodeURIComponent(id)}`);
}

export async function fetchConsultationPatientBrief(id, refresh = false) {
  return request(
    `/consultations/${encodeURIComponent(id)}/patient-brief${refresh ? '?refresh=1' : ''}`
  );
}

export async function sendConsultationMessage(id, content, messageType = 'text') {
  return request(`/consultations/${encodeURIComponent(id)}/messages`, {
    method: 'POST',
    body: { content, messageType },
  });
}

export async function shareReportToDoctor(consultationId, file) {
  const formData = new FormData();
  formData.append('report', file);
  return request(`/consultations/${encodeURIComponent(consultationId)}/share-report`, {
    method: 'POST',
    body: formData,
  });
}

export async function downloadSharedReport(consultationId, reportId, filename) {
  return downloadAuthenticatedFile(
    `/consultations/${encodeURIComponent(consultationId)}/shared-reports/${encodeURIComponent(reportId)}/download`,
    filename || 'shared-report.pdf'
  );
}

export async function issueDoctorReport(consultationId, { title, content, file }) {
  if (file) {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('content', content || '');
    formData.append('report', file);
    return request(`/consultations/${encodeURIComponent(consultationId)}/doctor-report`, {
      method: 'POST',
      body: formData,
    });
  }
  return request(`/consultations/${encodeURIComponent(consultationId)}/doctor-report`, {
    method: 'POST',
    body: { title, content },
  });
}

export async function downloadDoctorReport(reportId, filename) {
  return downloadAuthenticatedFile(
    `/consultations/doctor-reports/${encodeURIComponent(reportId)}/download`,
    filename || 'doctor-report.pdf'
  );
}

export async function submitConsultationFeedback(consultationId, { rating, comment }) {
  return request(`/consultations/${encodeURIComponent(consultationId)}/feedback`, {
    method: 'POST',
    body: { rating, comment },
  });
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------
export async function fetchAdminOverview() {
  return request('/admin/overview');
}

export async function fetchAdminDoctors() {
  return request('/admin/doctors');
}

export async function createAdminDoctor(payload) {
  return request('/admin/doctors', { method: 'POST', body: payload });
}

export async function approveAdminDoctor(id) {
  return request(`/admin/doctors/${encodeURIComponent(id)}/approve`, { method: 'POST' });
}

export async function rejectAdminDoctor(id) {
  return request(`/admin/doctors/${encodeURIComponent(id)}/reject`, { method: 'POST' });
}

export async function updateAdminDoctor(id, payload) {
  return request(`/admin/doctors/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function deleteAdminDoctor(id) {
  return request(`/admin/doctors/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function fetchAdminNetworkActivity() {
  return request('/admin/network-activity');
}

// ---------------------------------------------------------------------------
// Dictionary & medicines
// ---------------------------------------------------------------------------
export async function fetchDictionaryEntries({ search = '', category = 'All' } = {}) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (category && category !== 'All') params.set('category', category);
  const query = params.toString();
  return request(`/dictionary${query ? `?${query}` : ''}`);
}

export async function explainMedicalTermAI(term, context = '') {
  return request('/dictionary/explain', { method: 'POST', body: { term, context } });
}

export async function fetchMedicines({ search = '', category = 'All' } = {}) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (category && category !== 'All') params.set('category', category);
  const query = params.toString();
  return request(`/medicines${query ? `?${query}` : ''}`);
}

export async function fetchMedicineById(id) {
  return request(`/medicines/${encodeURIComponent(id)}`);
}

export async function explainMedicineAI(query) {
  return request('/medicines/explain', { method: 'POST', body: { query } });
}
