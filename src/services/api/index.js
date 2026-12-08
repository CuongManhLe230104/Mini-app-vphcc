/** Gọi API tập trung; ưu tiên backend local khi chạy trên localhost và dùng VITE_API_BASE_URL khi chạy trên Zalo. */
const ENV_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || "/api/v1").replace(/\/$/, "");
const IS_LOCAL_HOST = typeof location !== "undefined" && /^(localhost|127\.0\.0\.1):(3000|2999|5173)$/.test(location.host);
const BASE_URL = IS_LOCAL_HOST ? "http://localhost:3001/api/v1" : ENV_BASE_URL;

let mockHandler = null;
let mockResetHandler = null;

/** Bật bộ xử lý dữ liệu mẫu (chỉ cho phép ở chế độ dev/test, bị chặn ở bản build production). */
export function setApiMockHandler(handler, options = {}) {
  if (import.meta.env?.PROD) {
    mockHandler = null;
    mockResetHandler = null;
    return;
  }
  mockHandler = typeof handler === "function" ? handler : null;
  mockResetHandler = typeof options?.reset === "function" ? options.reset : null;
}

export function isMockApiActive() {
  return !import.meta.env?.PROD && Boolean(mockHandler);
}

/** Đặt lại dữ liệu mẫu đang chạy (nếu bộ mock có hỗ trợ). */
export function resetMockApiData() {
  if (isMockApiActive() && mockResetHandler) {
    return mockResetHandler();
  }
  return null;
}

async function request(path, options = {}) {
  const { headers: customHeaders, ...requestOptions } = options;
  if (mockHandler) {
    const method = String(requestOptions.method || "GET").toUpperCase();
    return await mockHandler(method, path, { ...requestOptions, headers: customHeaders });
  }
  const headers = new Headers(customHeaders);
  if (BASE_URL.includes("ngrok") && !headers.has("ngrok-skip-browser-warning")) {
    headers.set("ngrok-skip-browser-warning", "true");
  }
  if (typeof requestOptions.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  let res;
  try {
    res = await fetch(BASE_URL + path, { ...requestOptions, headers });
  } catch (error) {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      throw Object.assign(new Error("Không có kết nối mạng"), { code: "OFFLINE" });
    }
    throw error;
  }
  const text = res.status === 204 ? "" : await res.text();
  let data;
  if (text) {
    try { data = JSON.parse(text); }
    catch {
      if (res.ok) throw Object.assign(new Error("Máy chủ trả về dữ liệu không hợp lệ"), { status: res.status });
    }
  }
  if (!res.ok) {
    const detail = data && typeof data === "object" ? data : {};
    const message = Array.isArray(detail.message) ? detail.message.join("; ") : detail.message;
    throw Object.assign(new Error(message || "Yêu cầu không thành công"), detail, { status: res.status, message: message || "Yêu cầu không thành công" });
  }
  return data;
}

/** Uploaded images use the API origin, including when the Mini App runs inside Zalo. */
export function resolvePostImageUrl(value) {
  if (!value || typeof value !== "string") return "";
  if (/^https:\/\//i.test(value)) return value;
  if (!/^\/api\/v1\/media\/images\/[a-f0-9-]+\.webp$/.test(value)) return "";
  const origin = typeof location !== "undefined" ? location.origin : "http://localhost";
  return new URL(value, new URL(BASE_URL, origin)).href;
}

export const api = {
  get: (path, options = {}) => request(path, { ...options, method: "GET" }),
  post: (path, body, options = {}) => request(path, { ...options, method: "POST", body: JSON.stringify(body) }),
};
