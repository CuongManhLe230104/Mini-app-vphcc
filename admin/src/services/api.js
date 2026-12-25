/**
 * Dịch vụ API tập trung cho Admin Panel
 * Tất cả fetch đi qua đây — không gọi fetch trực tiếp trong component
 */

const BASE = (import.meta.env.VITE_API_BASE_URL || "/api/v1").replace(/\/$/, "");

/** Ghép đường dẫn ảnh đã tải lên theo origin của API (hỗ trợ cả khi Admin chạy khác domain với Backend). */
export function resolveMediaUrl(value) {
  if (!value || typeof value !== "string") return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (!value.startsWith("/")) return value;
  const origin = typeof location !== "undefined" ? location.origin : "http://localhost";
  return new URL(value, new URL(BASE, origin)).href;
}

function getToken() {
  return localStorage.getItem("admin_token");
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = new Headers();
  if (!(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.headers) {
    Object.entries(options.headers).forEach(([k, v]) => headers.set(k, v));
  }

  let res;
  try {
    res = await fetch(BASE + path, { ...options, headers });
  } catch (err) {
    throw Object.assign(new Error("Không thể kết nối tới máy chủ"), { code: "NETWORK_ERROR" });
  }

  const text = res.status === 204 ? "" : await res.text();
  let data;
  if (text) {
    try { data = JSON.parse(text); } catch { /* ignore */ }
  }

  if (res.status === 401) {
    localStorage.removeItem("admin_token");
    window.location.href = "/login";
    throw new Error("Phiên đăng nhập hết hạn");
  }

  if (!res.ok) {
    const msg = data?.message
      ? (Array.isArray(data.message) ? data.message.join("; ") : data.message)
      : `Lỗi ${res.status}`;
    throw Object.assign(new Error(msg), { status: res.status, data });
  }

  return data;
}

const get  = (path, opts = {}) => request(path, { ...opts, method: "GET" });
const post = (path, body, opts = {}) => request(path, { ...opts, method: "POST",  body: JSON.stringify(body ?? {}) });
const patch = (path, body, opts = {}) => request(path, { ...opts, method: "PATCH", body: JSON.stringify(body ?? {}) });
const put  = (path, body, opts = {}) => request(path, { ...opts, method: "PUT",   body: JSON.stringify(body ?? {}) });
const del  = (path, opts = {}) => request(path, { ...opts, method: "DELETE" });

export const api = {
  uploadPostImage: (file) => {
    const body = new FormData();
    body.append("file", file);
    return request("/media/images", { method: "POST", body });
  },
  getAudit: (page = 1) => get(`/audit?page=${page}&limit=20`),
  // Auth
  login: (username, password) => post("/auth/admin/login", { username, password }),
  me: () => get("/auth/me"),

  // Center
  getCenter: () => get("/center"),
  updateCenter: (data) => patch("/center", data),

  // Procedure Fields
  getFields: () => get("/procedures/fields"),

  // Procedures
  getProcedures: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v !== undefined && v !== "" && q.append(k, v));
    return get(`/procedures/admin/all?${q}`);
  },
  createProcedure: (data) => post("/procedures", data),
  updateProcedure: (id, data) => patch(`/procedures/${id}`, data),
  deleteProcedure: (id) => del(`/procedures/${id}`),

  // Posts (admin)
  getPostsAdmin: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v !== undefined && v !== "" && q.append(k, v));
    return get(`/posts/admin/all?${q}`);
  },
  deletePost: (id) => del(`/posts/admin/${id}`),
  updatePost: (id, data) => patch(`/posts/admin/${id}`, data),
  createDraft: (data) => post("/posts/admin/draft", data),
  publishPostNow: (data) => post("/posts/admin/publish-now", data),
  publishExistingPostNow: (id, data) => post(`/posts/admin/${id}/publish-now`, data),
  returnPostToDraft: (id, version) => post(`/posts/admin/${id}/return-to-draft`, { version }),
  submitPost: (id, version) => post(`/posts/admin/${id}/submit`, { version }),
  publishPost: (id, version) => post(`/posts/admin/${id}/publish`, { version }),
  rejectPost: (id, note, version) => post(`/posts/admin/${id}/reject`, { note, version }),

  // Notices
  getNotices: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v !== undefined && v !== "" && q.append(k, v));
    return get(`/notices/admin/all?${q}`);
  },
  getNoticeFilters: () => get("/notices/filters/metadata"),
  getNoticeSources: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v !== undefined && v !== "" && q.append(k, v));
    return get(`/notices/admin/sources?${q}`);
  },
  importNoticeInventory: (publishRecommendedSamples = false) =>
    post("/notices/admin/import-inventory", { publishRecommendedSamples }),
  updateNoticeSource: (sourceId, data) =>
    patch(`/notices/admin/sources/${sourceId}`, data),
  submitNotice: (id) => post(`/notices/admin/${id}/submit`, {}),
  publishNotice: (id, data = {}) => post(`/notices/admin/${id}/publish`, data),
  revokeNotice: (id, reason) => post(`/notices/admin/${id}/revoke`, { reason }),
  setNoticeProcedures: (id, links) =>
    put(`/notices/admin/${id}/procedures`, { links }),
  createNotice: (data) => post("/notices", data),
  updateNotice: (id, data) => patch(`/notices/${id}`, data),

  // FAQs
  getFaqsAdmin: () => get("/faqs/admin/all"),
  createFaq: (data) => post("/faqs", data),
  updateFaq: (id, data) => patch(`/faqs/${id}`, data),
  deleteFaq: (id) => del(`/faqs/${id}`),

  // Queue & Appointments (Vận hành quầy & Cấu hình)
  getQueueCounters: () => get("/queue/admin/counters"),
  getCounterBoard: (counterId, date) => get(`/queue/admin/counters/${counterId}/board${date ? `?date=${encodeURIComponent(date)}` : ""}`),
  getCounterEvents: (counterId, date) => get(`/queue/admin/counters/${counterId}/events${date ? `?date=${encodeURIComponent(date)}` : ""}`),
  lookupQueueCode: (code) => get(`/queue/admin/lookup/${encodeURIComponent(code)}`),
  issueWalkInTicket: (counterId, data, idempotencyKey) =>
    post(`/queue/admin/counters/${counterId}/walk-in`, data, idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : {}),
  callNextTicket: (counterId) => post(`/queue/admin/counters/${counterId}/call-next`, {}),
  recallTicket: (ticketId) => post(`/queue/admin/tickets/${ticketId}/recall`, {}),
  serveTicket: (ticketId) => post(`/queue/admin/tickets/${ticketId}/serve`, {}),
  startServingTicket: (ticketId) => post(`/queue/admin/tickets/${ticketId}/serve`, {}),
  completeTicket: (ticketId) => post(`/queue/admin/tickets/${ticketId}/complete`, {}),
  noShowTicket: (ticketId, reason) => post(`/queue/admin/tickets/${ticketId}/no-show`, { reason }),
  transferTicket: (ticketId, data) => post(`/queue/admin/tickets/${ticketId}/transfer`, data),
  checkInAppointment: (appointmentId) => post(`/queue/admin/appointments/${appointmentId}/check-in`, {}),
  noShowAppointment: (appointmentId, reason) => post(`/queue/admin/appointments/${appointmentId}/no-show`, { reason }),
  cancelAdminAppointment: (appointmentId, reason) => post(`/queue/admin/appointments/${appointmentId}/cancel`, { reason }),

  // Cấu hình quầy & Lịch phục vụ (SUPER_ADMIN)
  getStaffCandidates: () => get("/queue/admin/staff-candidates"),
  setupStandardCounters: () => post("/queue/admin/setup-standard-counters", {}),
  createCounter: (data) => post("/queue/admin/counters", data),
  updateCounter: (counterId, data) => patch(`/queue/admin/counters/${counterId}`, data),
  setCounterSchedules: (counterId, windows) => put(`/queue/admin/counters/${counterId}/schedules`, { windows }),
  addCounterClosure: (counterId, data) => post(`/queue/admin/counters/${counterId}/closures`, data),
  removeCounterClosure: (counterId, closureId) => del(`/queue/admin/counters/${counterId}/closures/${closureId}`),
  setCounterStaff: (counterId, adminIds) => put(`/queue/admin/counters/${counterId}/staff`, { adminIds }),

  // Góp ý người dân (Cán bộ, chuyên viên xem; SUPER_ADMIN xuất Excel tổng hợp)
  getFeedbackList: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && q.append(k, v));
    const qs = q.toString();
    return get(`/admin/feedback${qs ? `?${qs}` : ""}`);
  },
  getFeedbackDetail: (id) => get(`/admin/feedback/${encodeURIComponent(id)}`),
  exportFeedbackExcel: async (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && q.append(k, v));
    const qs = q.toString();
    const token = getToken();
    const res = await fetch(`${BASE}/admin/feedback/export${qs ? `?${qs}` : ""}`, {
      method: "GET",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.status === 401) {
      localStorage.removeItem("admin_token");
      window.location.href = "/login";
      throw new Error("Phiên đăng nhập hết hạn");
    }
    if (!res.ok) {
      let msg = `Lỗi ${res.status}`;
      try {
        const errJson = await res.json();
        if (errJson?.message) msg = Array.isArray(errJson.message) ? errJson.message.join("; ") : errJson.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const fileName = match?.[1] || `Tong-hop-gop-y-${new Date().toISOString().slice(0, 10)}.xlsx`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

