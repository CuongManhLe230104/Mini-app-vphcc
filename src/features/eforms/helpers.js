import { getInteractiveSchema } from "./schemas.js";

/** Lọc danh sách tệp PDF công khai của một biểu mẫu eForm. */
export function getPdfFiles(eform) {
  if (!eform) return [];
  if (Array.isArray(eform.pdfFiles)) return eform.pdfFiles;
  return (eform.files || []).filter((f) => f.ext === "pdf");
}

/** Lấy tệp PDF ưu tiên hiển thị (bản ví dụ điền sẵn -> mẫu trống -> tệp đầu tiên). */
export function getPrimaryPdf(eform, preferredKind = "filled") {
  const pdfs = getPdfFiles(eform);
  return (
    pdfs.find((f) => f.kind === preferredKind) ||
    pdfs.find((f) => f.kind === "blank") ||
    pdfs[0] ||
    null
  );
}

/** Tạo đường dẫn điều hướng thống nhất tới luồng Đặt lịch kèm ngữ cảnh thủ tục / eForm. */
export function buildQueueBookingUrl({ fieldSlug, procedureId, submissionId, step } = {}) {
  const params = new URLSearchParams({ tab: "book" });
  if (fieldSlug) params.set("field", fieldSlug);
  if (procedureId) params.set("procedure", procedureId);
  if (submissionId) params.set("eformSubmissionId", submissionId);
  if (step) params.set("step", String(step));
  return `/queue?${params.toString()}`;
}

const BOOKING_CONTEXT_KEYS = ["field", "procedure", "eformSubmissionId", "step"];

/** Ngữ cảnh từ liên kết chỉ dùng để khởi tạo một lần, không ghi đè lựa chọn tiếp theo. */
export function consumeBookingContext(params) {
  const next = new URLSearchParams(params);
  BOOKING_CONTEXT_KEYS.forEach((key) => next.delete(key));
  return next;
}

export function resolveBookingContext(params, fields, submissions = []) {
  const submissionId = params.get("eformSubmissionId");
  const candidate = submissions.find((item) => item.id === submissionId);
  const fieldKey = params.get("field") || candidate?.fieldId || candidate?.fieldSlug;
  const field = fields.find(
    (item) =>
      item.id === fieldKey ||
      item.slug === fieldKey ||
      (candidate?.procedureId && (item.procedures || []).some((p) => p.id === candidate.procedureId)),
  );
  const procedureId = params.get("procedure") || candidate?.procedureId;
  const procedure = field?.procedures?.find((item) => item.id === procedureId);
  const submission = candidate?.status === "DRAFT_READY" &&
    candidate.procedureId === procedure?.id ? candidate : null;
  return {
    field,
    procedure,
    submission,
    error: submissionId && !submission
      ? "Phiếu không còn sẵn sàng hoặc không khớp thủ tục. Vui lòng chọn lại phiếu."
      : "",
  };
}

/**
 * Tìm lĩnh vực (UUID) và thủ tục tương ứng trong danh mục /queue/catalog cho một phiếu eForm.
 * Tránh truyền fieldSlug vào API backend vốn yêu cầu fieldId là UUID.
 */
export function resolveFieldForSubmission(fields, submission) {
  if (!submission || !Array.isArray(fields)) return { field: null, procedure: null };
  const field =
    fields.find(
      (item) =>
        (submission.fieldId && item.id === submission.fieldId) ||
        (submission.fieldSlug && item.slug === submission.fieldSlug) ||
        (submission.procedureId && (item.procedures || []).some((p) => p.id === submission.procedureId)),
    ) || null;
  const procedure =
    field?.procedures?.find((p) => p.id === submission.procedureId) || null;
  return { field, procedure };
}

/**
 * Chuẩn hóa số điện thoại gửi sang POST /queue/appointments khớp CreateAppointmentDto (/^(\+84|84|0)\d{8,10}$/).
 */
export function normalizeBookingPhone(raw) {
  return String(raw ?? "").replace(/[\s.\-()]/g, "").trim();
}

/** Lấy số thứ tự eForm (stt) từ metadata thủ tục / lịch hẹn do API trả về. */
export function getEformStt(item) {
  return item?.eform?.stt || item?.stt || "";
}

/** Kiểm tra thủ tục hoặc lịch hẹn có hỗ trợ điền eForm trực tuyến hay không. */
export function supportsInteractiveEform(item) {
  if (!item) return false;
  if (typeof item.supportsInteractive === "boolean") return item.supportsInteractive;
  if (typeof item.eform?.supportsInteractive === "boolean") return item.eform.supportsInteractive;
  return Boolean(getInteractiveSchema(getEformStt(item)));
}

/** Khởi tạo đối tượng bản xem trước nháp (chưa lưu backend) để hiển thị PDF trực tiếp. */
export function createDraftPreviewSubmission(eform, schema, values) {
  if (!eform || !schema) return null;
  return {
    isDraft: true,
    stt: eform.stt,
    procedureId: eform.id || eform.procedureId || "",
    procedureCode: eform.code || eform.procedureCode || "",
    procedureName: eform.name || eform.procedureName || "",
    fieldSlug: eform.fieldSlug || "",
    fieldLabel: eform.fieldLabel || "",
    counterCode: eform.counterCode || "",
    formCode: schema.formCode,
    formTitle: schema.formTitle,
    legalBasis: schema.legalBasis,
    files: getPdfFiles(eform),
    values,
  };
}
