import { isMockApiActive } from "../services/api/index.js";

/**
 * Cờ bật/tắt tập trung cho các tính năng đang phát triển.
 * - Khi tắt: giữ nguyên trạng thái "Đang phát triển", không gọi endpoint backend chưa triển khai.
 * - Khi chạy chế độ mock ở môi trường DEV: tự động mở để kiểm thử trọn luồng.
 */
export function isQueueEnabled(env = import.meta.env) {
  return isMockApiActive() || env?.VITE_ENABLE_QUEUE === "true";
}

export function isEformEnabled(env = import.meta.env) {
  return isMockApiActive() || env?.VITE_ENABLE_EFORM === "true";
}
