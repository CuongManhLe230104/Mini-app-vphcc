import { getInteractiveSchema } from "./schemas.js";
import { parseBuildArea } from "./value-parsers.js";

export function getFieldMaxLength(field) {
  return field.maxLength ?? (field.type === "textarea" ? 2000 : field.type === "tel" ? 25 : 300);
}

export function isFieldRequired(field, values) {
  return Boolean(field.required || (field.requiredWhen &&
    values?.[field.requiredWhen.field] === field.requiredWhen.equals));
}

function isValidPhone(raw) {
  const compact = raw.replace(/[\s.\-()]/g, "");
  const local = compact.startsWith("+84") ? `0${compact.slice(3)}` : compact;
  return /^0[35789]\d{8}$/.test(local) || /^02\d{8,9}$/.test(local);
}

function isValidBirthDate(raw, today) {
  const match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return false;
  const [, day, month, year] = match.map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const entered = year * 10000 + month * 100 + day;
  const current = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
  return day <= days[month - 1] && entered <= current;
}

/**
 * Kiểm tra dữ liệu người dân nhập vào phiếu eForm trực tuyến.
 */
export function validateEformValues(stt, values = {}, { allowIncomplete = false, today = new Date() } = {}) {
  const schema = getInteractiveSchema(stt);
  if (!schema) {
    return {
      valid: false,
      errors: { _form: "Thủ tục này chưa hỗ trợ điền trực tuyến trên Mini App." },
    };
  }

  const errors = {};
  for (const field of schema.fields) {
    const val = String(values?.[field.key] ?? "").trim();
    if (!val) {
      if (!allowIncomplete && isFieldRequired(field, values)) {
        errors[field.key] = `Vui lòng nhập hoặc chọn "${field.label}".`;
      }
      continue;
    }
    if (val.length > getFieldMaxLength(field)) {
      errors[field.key] = `Mục này tối đa ${getFieldMaxLength(field)} ký tự.`;
    } else if (field.type === "select" && !field.options?.includes(val)) {
      errors[field.key] = "Vui lòng chọn một giá trị trong danh sách.";
    } else if (field.format === "citizen-id" && !/^\d{12}$/.test(val)) {
      errors[field.key] = "Số CCCD/định danh cá nhân phải gồm 12 chữ số.";
    } else if (field.type === "tel" && !isValidPhone(val)) {
      errors[field.key] = "Nhập số điện thoại Việt Nam hợp lệ, bắt đầu bằng 0 hoặc +84.";
    } else if (field.format === "birth-date" && !isValidBirthDate(val, today)) {
      errors[field.key] = "Nhập ngày sinh hợp lệ theo DD/MM/YYYY, không ở tương lai.";
    } else if (field.format === "nonnegative-integer" && !/^\d+$/.test(val)) {
      errors[field.key] = "Vui lòng nhập số nguyên không âm.";
    } else if (field.format === "build-area") {
      const area = parseBuildArea(val);
      if (![area.floor1, area.totalFloor].every((part) => Number(part.replace(",", ".")) > 0)) {
        errors[field.key] = "Nhập đủ hai diện tích dương, ví dụ: 90 m² / Tổng sàn 160 m².";
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
