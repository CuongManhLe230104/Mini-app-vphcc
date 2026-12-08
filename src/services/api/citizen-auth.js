/**
 * Quản lý phiên xác thực công dân cho các thao tác cá nhân (Đặt lịch, Phiếu eForm chứa PII).
 * Ưu tiên xác minh qua Zalo Access Token tại backend (/auth/zalo -> JWT).
 * Fallback sang CitizenSession chỉ khi chạy trình duyệt dev hoặc chưa cấp quyền Graph API.
 */
import { api } from "./index.js";
import { getZaloAccessToken } from "../zalo/index.js";

const CITIZEN_JWT_KEY = "nt_citizen_jwt";
const CITIZEN_SESSION_KEY = "nt_citizen_session_key";

export function getOrCreateCitizenSessionKey() {
  try {
    const existing = localStorage.getItem(CITIZEN_SESSION_KEY);
    if (existing && /^[a-zA-Z0-9_-]{16,64}$/.test(existing)) return existing;
    const randomPart =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID().replace(/-/g, "")
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}_${Math.random().toString(36).slice(2, 12)}`;
    const generated = `cs_${randomPart}`.slice(0, 48);
    localStorage.setItem(CITIZEN_SESSION_KEY, generated);
    return generated;
  } catch {
    return `cs_mem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

export async function ensureCitizenAuthHeader(forceFallback = false) {
  if (!forceFallback) {
    try {
      const cached = sessionStorage.getItem(CITIZEN_JWT_KEY);
      if (cached) return `Bearer ${cached}`;
    } catch {
      // Bỏ qua lỗi truy cập sessionStorage
    }
    try {
      const zaloToken = await getZaloAccessToken();
      if (zaloToken && zaloToken !== "DEFAULT ACCESS TOKEN") {
        const authRes = await api.post("/auth/zalo", { accessToken: zaloToken });
        if (authRes?.accessToken) {
          try {
            sessionStorage.setItem(CITIZEN_JWT_KEY, authRes.accessToken);
          } catch {
            // Bỏ qua lỗi lưu sessionStorage
          }
          return `Bearer ${authRes.accessToken}`;
        }
      }
    } catch {
      // Khi chạy trên trình duyệt dev, Zalo Simulator hoặc chưa cấp quyền Graph API,
      // chuyển sang phiên thiết bị để tiếp tục các luồng không bắt buộc Graph API.
    }
  }
  return `CitizenSession ${getOrCreateCitizenSessionKey()}`;
}

export async function authedRequest(method, path, body, headers = {}, options = {}) {
  const normalizedMethod = String(method || "GET").toUpperCase();
  let authHeader = await ensureCitizenAuthHeader(false);

  const send = (auth) => {
    const mergedOptions = {
      ...options,
      headers: { ...headers, Authorization: auth },
    };
    return normalizedMethod === "GET"
      ? api.get(path, mergedOptions)
      : api.post(path, body, mergedOptions);
  };

  try {
    return await send(authHeader);
  } catch (err) {
    if (err?.status === 401) {
      try {
        sessionStorage.removeItem(CITIZEN_JWT_KEY);
      } catch {
        // Bỏ qua lỗi xóa sessionStorage
      }
      authHeader = await ensureCitizenAuthHeader(true);
      return await send(authHeader);
    }
    throw err;
  }
}

export const authedApi = {
  get: (path, options = {}) => authedRequest("GET", path, undefined, options.headers || {}, options),
  post: (path, body, options = {}) => authedRequest("POST", path, body, options.headers || {}, options),
};
