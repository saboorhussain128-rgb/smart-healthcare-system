import { API_BASE_URL } from "../config/constants";

const TOKEN_STORAGE_KEY = "smartcare_token";

export function getStoredToken() {
  return (
    localStorage.getItem(TOKEN_STORAGE_KEY) ||
    sessionStorage.getItem(TOKEN_STORAGE_KEY) ||
    ""
  );
}

export function setStoredToken(token, remember = true) {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  if (!token) return;
  if (remember) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
}

export async function apiRequest(path, options = {}) {
  const token = options.token ?? getStoredToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    const networkError = new Error(
      "Cannot reach the backend server. Start backend/ locally or use Demo Preview."
    );
    networkError.isNetworkError = true;
    throw networkError;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      data.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function checkBackendHealth() {
  return apiRequest("/health", { token: "" });
}

export function registerUser(payload) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
    token: "",
  });
}

export function loginUser(payload) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
    token: "",
  });
}

export function getCurrentUser(token) {
  return apiRequest("/auth/me", { token });
}

export function changePasswordRequest(payload) {
  return apiRequest("/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// Phase 4 — Patient Management APIs
export function getMyPatientProfile() {
  return apiRequest("/patients/me");
}

export function updateMyPatientProfile(payload) {
  return apiRequest("/patients/me", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function addMedicalHistoryEntry(payload) {
  return apiRequest("/patients/me/medical-history", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteMedicalHistoryEntry(entryId) {
  return apiRequest(`/patients/me/medical-history/${entryId}`, {
    method: "DELETE",
  });
}

export function addFamilyMember(payload) {
  return apiRequest("/patients/me/family", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteFamilyMember(memberId) {
  return apiRequest(`/patients/me/family/${memberId}`, {
    method: "DELETE",
  });
}

export function listPatients(search = "") {
  const qs = search ? `?search=${encodeURIComponent(search)}` : "";
  return apiRequest(`/patients${qs}`);
}

// Phase 5 — Doctor Management APIs
export function listDoctors(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  const qs = query.toString() ? `?${query.toString()}` : "";
  return apiRequest(`/doctors${qs}`, { token: "" });
}

export function getDoctorSpecializations() {
  return apiRequest("/doctors/specializations", { token: "" });
}

export function getMyDoctorProfile() {
  return apiRequest("/doctors/me");
}

export function updateMyDoctorProfile(payload) {
  return apiRequest("/doctors/me", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function updateMyAvailability(availabilityStatus) {
  return apiRequest("/doctors/me/availability", {
    method: "PUT",
    body: JSON.stringify({ availabilityStatus }),
  });
}

export function updateMySchedule(weeklySchedule) {
  return apiRequest("/doctors/me/schedule", {
    method: "PUT",
    body: JSON.stringify({ weeklySchedule }),
  });
}

// Phase 6 — Appointment Management APIs
export function bookAppointment(payload) {
  return apiRequest("/appointments", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getMyAppointments(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  const qs = query.toString() ? `?${query.toString()}` : "";
  return apiRequest(`/appointments/my${qs}`);
}

export function getDoctorQueue(date = "") {
  const qs = date ? `?date=${encodeURIComponent(date)}` : "";
  return apiRequest(`/appointments/queue${qs}`);
}

export function rescheduleAppointment(id, payload) {
  return apiRequest(`/appointments/${id}/reschedule`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function cancelAppointment(id, reason = "") {
  return apiRequest(`/appointments/${id}/cancel`, {
    method: "PUT",
    body: JSON.stringify({ reason }),
  });
}

export function updateAppointmentStatus(id, status, notes) {
  return apiRequest(`/appointments/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ status, ...(notes !== undefined ? { notes } : {}) }),
  });
}

// Phase 7 — Medical Records APIs
export function getMyMedicalRecords(type = "") {
  const qs = type ? `?type=${encodeURIComponent(type)}` : "";
  return apiRequest(`/records/my${qs}`);
}

export function createMedicalRecord(payload) {
  const isFormData = payload instanceof FormData;
  return apiRequest("/records", {
    method: "POST",
    body: isFormData ? payload : JSON.stringify(payload),
  });
}

export function deleteMedicalRecord(recordId) {
  return apiRequest(`/records/${recordId}`, {
    method: "DELETE",
  });
}

export async function downloadMedicalRecordFile(recordId, fallbackName = "record") {
  const token = getStoredToken();
  const response = await fetch(`${API_BASE_URL}/records/${recordId}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || "Could not download file.");
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fallbackName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

// Phase 8 — Hospital Administration APIs
export function getHospitalOverview() {
  return apiRequest("/hospitals/overview");
}

export function listHospitals() {
  return apiRequest("/hospitals", { token: "" });
}

export function registerHospital(payload) {
  return apiRequest("/hospitals", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteHospital(hospitalId) {
  return apiRequest(`/hospitals/${hospitalId}`, { method: "DELETE" });
}

export function addHospitalDepartment(hospitalId, payload) {
  return apiRequest(`/hospitals/${hospitalId}/departments`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteHospitalDepartment(hospitalId, deptId) {
  return apiRequest(`/hospitals/${hospitalId}/departments/${deptId}`, {
    method: "DELETE",
  });
}

export function addHospitalStaff(hospitalId, payload) {
  return apiRequest(`/hospitals/${hospitalId}/staff`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateHospitalStaff(hospitalId, staffId, payload) {
  return apiRequest(`/hospitals/${hospitalId}/staff/${staffId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteHospitalStaff(hospitalId, staffId) {
  return apiRequest(`/hospitals/${hospitalId}/staff/${staffId}`, {
    method: "DELETE",
  });
}

// Phase 9 — Advanced Features APIs
export function createVideoRoom(payload = {}) {
  return apiRequest("/advanced/video/room", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getNotifications() {
  return apiRequest("/advanced/notifications");
}

export function markNotificationRead(id) {
  return apiRequest(`/advanced/notifications/${id}/read`, { method: "PUT" });
}

export function markAllNotificationsRead() {
  return apiRequest("/advanced/notifications/read-all", { method: "PUT" });
}

export function getPayments() {
  return apiRequest("/advanced/payments");
}

export function createSandboxPayment(payload) {
  return apiRequest("/advanced/payments", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function askHealthAssistant(message) {
  return apiRequest("/advanced/assistant/chat", {
    method: "POST",
    body: JSON.stringify({ message }),
    token: "",
  });
}

export function getPlatformAnalytics() {
  return apiRequest("/advanced/analytics");
}

// Phase 11 — Advanced Security APIs
export function setupTwoFactor() {
  return apiRequest("/security/2fa/setup", { method: "POST" });
}

export function verifyTwoFactor(code) {
  return apiRequest("/security/2fa/verify", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export function disableTwoFactor(payload) {
  return apiRequest("/security/2fa/disable", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function requestPasswordReset(email) {
  return apiRequest("/security/password-reset/request", {
    method: "POST",
    body: JSON.stringify({ email }),
    token: "",
  });
}

export function confirmPasswordReset(token, newPassword) {
  return apiRequest("/security/password-reset/confirm", {
    method: "POST",
    body: JSON.stringify({ token, newPassword }),
    token: "",
  });
}

export function getActiveSessions() {
  return apiRequest("/security/sessions");
}

export function revokeSession(id) {
  return apiRequest(`/security/sessions/${id}`, { method: "DELETE" });
}

export function revokeOtherSessions() {
  return apiRequest("/security/sessions/revoke-others", { method: "POST" });
}

export function getAuditLogs(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) query.set(k, v);
  });
  const qs = query.toString() ? `?${query.toString()}` : "";
  return apiRequest(`/security/audit-logs${qs}`);
}

export function getSecurityMonitor() {
  return apiRequest("/security/monitor");
}

// Phase 12 — Healthcare Integrations APIs
export function getIntegrationCatalog() {
  return apiRequest("/integrations/catalog", { token: "" });
}

export function getIntegrationOrders() {
  return apiRequest("/integrations/orders");
}

export function submitIntegrationOrder(type, payload) {
  const paths = {
    pharmacy: "/integrations/pharmacy",
    laboratory: "/integrations/laboratory",
    ambulance: "/integrations/ambulance",
    insurance: "/integrations/insurance",
    payment_gateway: "/integrations/payment-gateway/intent",
  };
  return apiRequest(paths[type], {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function exportFhirBundle() {
  return apiRequest("/integrations/hms/fhir-export", { method: "POST" });
}

// Phase 13 — AI-Powered Healthcare APIs
export function summarizeMedicalReport(text) {
  return apiRequest("/ai/summarize-report", {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

export function getSmartAppointmentAdvice(payload) {
  return apiRequest("/ai/recommend-appointments", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getDoctorRecommendations(query) {
  return apiRequest("/ai/recommend-doctors", {
    method: "POST",
    body: JSON.stringify({ query }),
  });
}

export function runAdminAssistant(payload) {
  return apiRequest("/ai/admin-assist", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getAiHealthTrends() {
  return apiRequest("/ai/health-trends");
}
