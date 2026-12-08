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
  const fieldKey = params.get("field") || candidate?.fieldSlug;
  const field = fields.find((item) => item.id === fieldKey || item.slug === fieldKey);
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
