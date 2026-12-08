/**
 * services/zalo/index.js
 *
 * Đóng gói toàn bộ zmp-sdk.
 * Màn hình không gọi zmp-sdk trực tiếp — dùng qua đây.
 *
 * Quy tắc:
 * - Phân biệt môi trường browser (dev) và Zalo thật
 * - Xử lý luồng khi người dùng từ chối quyền
 * - Không dùng Zalo user ID do client tự gửi làm bằng chứng xác thực
 * - Khóa bí mật chỉ nằm ở backend
 */

import {
  getAccessToken,
  getUserInfo,
  getPhoneNumber,
  getSetting,
  authorize,
  followOA,
  openChat,
  openPhone,
  openWebview,
  openMediaPicker,
  getSystemInfo,
} from "zmp-sdk";

/** Lấy access token để backend xác minh */
export async function getZaloAccessToken() {
  try {
    return await getAccessToken({});
  } catch (err) {
    console.error("[zalo] getAccessToken failed");
    throw err;
  }
}

/** Lấy thông tin người dùng — chỉ khi thực sự cần */
export async function getZaloUserInfo() {
  try {
    return await getUserInfo({});
  } catch (err) {
    console.error("[zalo] getUserInfo failed");
    throw err;
  }
}

/** Lấy số điện thoại — token xử lý ở backend, không lộ client */
export async function getZaloPhoneNumber() {
  try {
    const { token } = await getPhoneNumber({});
    return token; // gửi token về backend để backend giải mã
  } catch (err) {
    console.error("[zalo] getPhoneNumber failed");
    throw err;
  }
}

/** Xin quyền — có luồng xử lý khi từ chối */
export async function requestPermission(permissions) {
  try {
    const settings = await getSetting({});
    const missing = permissions.filter((p) => !settings.authSetting[p]);
    if (missing.length > 0) {
      await authorize({ scopes: missing });
    }
  } catch (err) {
    console.warn("[zalo] authorize failed or denied");
    throw err;
  }
}

/** Quan tâm OA — khi người dân chủ động bấm */
export async function followZaloOA(oaId) {
  if (!oaId) throw new Error("Kênh Zalo OA chưa được cấu hình");
  try {
    await followOA({ id: oaId });
  } catch (err) {
    console.error("[zalo] followOA failed");
    throw err;
  }
}

/** Mở chat với OA chính thức */
export async function openZaloChat(oaId) {
  if (!oaId) throw new Error("Kênh Zalo OA chưa được cấu hình");
  return openChat({ type: "oa", id: oaId });
}

/** Gọi điện hotline đã xác nhận */
export async function callHotline(phoneNumber) {
  const normalized = String(phoneNumber ?? "").replace(/[\s().-]/g, "");
  if (!/^\+?\d{8,15}$/.test(normalized)) throw new Error("Số hotline chưa được cấu hình chính thức");
  phoneNumber = normalized;
  return openPhone({ phoneNumber });
}

/** Kiểm tra ứng dụng có đang chạy trong môi trường Zalo Mini App thật hay trình duyệt dev */
export function isRunningInZalo() {
  if (typeof window === "undefined") return false;
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  return Boolean(window.ZaloJavaScriptInterface || /Zalo/i.test(ua));
}

/** Mở webview cổng dịch vụ công / tài liệu chính thức (chỉ fallback tab mới khi chạy trình duyệt dev) */
export async function openServicePortal(url) {
  if (!url || !/^https:\/\//i.test(url)) throw new Error("Đường dẫn dịch vụ chưa được cấu hình hợp lệ");
  try {
    return await openWebview({ url });
  } catch (err) {
    if (!isRunningInZalo() && typeof window !== "undefined" && typeof window.open === "function") {
      window.open(url, "_blank", "noopener,noreferrer");
      return undefined;
    }
    throw err;
  }
}

/**
 * Lưu hoặc chia sẻ tệp PDF đã tạo từ client.
 * - Trình duyệt thường: tải trực tiếp qua Blob URL.
 * - Zalo WebView: WebView thường chặn <a download> với Blob, nên ưu tiên Web Share API nếu thiết bị hỗ trợ;
 *   nếu không hỗ trợ sẽ báo rõ cho người dân thay vì giả lập tải thành công.
 */
export async function savePdfFile(pdfBytes, filename) {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { filename, mode: "noop" };
  }
  const blob = new Blob([pdfBytes], { type: "application/pdf" });

  if (isRunningInZalo()) {
    if (typeof File !== "undefined" && typeof navigator !== "undefined" && typeof navigator.share === "function") {
      const file = new File([blob], filename, { type: "application/pdf" });
      if (typeof navigator.canShare !== "function" || navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return { filename, mode: "share" };
      }
    }
    throw new Error(
      "Zalo trên thiết bị này chưa hỗ trợ tải trực tiếp tệp PDF tạo tại máy. Bạn có thể xem trước ở trên hoặc mở bản PDF gốc trên Google Drive.",
    );
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return { filename, mode: "download" };
}

/** Chọn ảnh — tệp lưu qua backend riêng */
export async function pickMedia(config = {}) {
  try {
    return await openMediaPicker(config);
  } catch (err) {
    console.error("[zalo] openMediaPicker failed");
    throw err;
  }
}

/** Lấy theme Zalo để đồng bộ giao diện */
export function getZaloTheme() {
  return getSystemInfo().zaloTheme;
}

