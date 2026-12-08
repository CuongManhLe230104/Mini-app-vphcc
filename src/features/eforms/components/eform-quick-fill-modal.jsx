import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, Text, useSnackbar } from "zmp-ui";
import { useHeaderOffset } from "../../../components/use-header-offset";
import { api, isMockApiActive } from "../../../services/api";
import { authedApi } from "../../../services/api/citizen-auth";
import { createDraftPreviewSubmission } from "../helpers";
import { getInteractiveSchema } from "../schemas";
import { useEformForm } from "../use-eform-form";
import EformFieldList from "./eform-field-list";
import EformPreviewModal from "./eform-preview-modal";

/**
 * Hộp thoại điền nhanh eForm ngay trong luồng Đặt lịch hẹn, kèm nút xem trước PDF trực tiếp.
 * Gửi dữ liệu phiếu kèm phiên xác thực công dân (authedApi) và chỉ nạp metadata từ API/props.
 */
export default function EformQuickFillModal({
  isOpen,
  procedureId,
  stt,
  eformMeta,
  onClose,
  onSaved,
}) {
  const { openSnackbar } = useSnackbar();
  const [loadedMeta, setLoadedMeta] = useState(null);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [metaError, setMetaError] = useState("");
  const [saving, setSaving] = useState(false);
  const [draftPreview, setDraftPreview] = useState(null);
  const headerOffset = useHeaderOffset(isOpen);

  const effectiveStt = stt || eformMeta?.stt || loadedMeta?.stt || "";
  const eform = eformMeta || loadedMeta;
  const schema = getInteractiveSchema(effectiveStt);
  const mockMode = isMockApiActive();

  const { values, errors, setFieldValue, clearValues, applySampleValues, validate } = useEformForm(
    schema,
    `${isOpen}-${effectiveStt}`,
  );

  useEffect(() => {
    if (!isOpen) {
      setDraftPreview(null);
      setMetaError("");
      return undefined;
    }
    if (eformMeta) {
      setLoadedMeta(null);
      setLoadingMeta(false);
      setMetaError("");
      return undefined;
    }
    const lookupKey = stt || procedureId;
    if (!lookupKey) return undefined;

    let active = true;
    setLoadingMeta(true);
    setMetaError("");
    api
      .get(`/eforms/${encodeURIComponent(lookupKey)}`)
      .then((data) => {
        if (active) setLoadedMeta(data);
      })
      .catch((err) => {
        if (active) setMetaError(err?.message || "Không tải được thông tin biểu mẫu.");
      })
      .finally(() => {
        if (active) setLoadingMeta(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, stt, procedureId, eformMeta]);

  if (!isOpen) return null;
  if (!schema && !loadingMeta && !metaError) return null;

  const sampleValues = mockMode ? eform?.sampleValues || null : null;

  const handleAutoSample = () => {
    if (!sampleValues) return;
    applySampleValues(sampleValues);
    openSnackbar({ text: "Đã điền nhanh dữ liệu mẫu.", type: "success" });
  };

  const handleOpenPreview = () => {
    if (!validate({ allowIncomplete: true }).valid) {
      openSnackbar({ text: "Vui lòng kiểm tra các mục chưa hợp lệ trước khi xem PDF.", type: "error" });
      return;
    }
    const preview = createDraftPreviewSubmission(
      eform || { stt: effectiveStt, id: procedureId },
      schema,
      values,
    );
    if (preview) setDraftPreview(preview);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    const check = validate();
    if (!check.valid) {
      openSnackbar({ text: "Vui lòng kiểm tra các mục được đánh dấu.", type: "error" });
      return;
    }
    setSaving(true);
    try {
      const saved = await authedApi.post("/eforms/submissions", {
        stt: effectiveStt,
        procedureId: eform?.id || procedureId,
        values,
      });
      if (typeof onSaved === "function") {
        await onSaved(saved);
      } else {
        openSnackbar({ text: `Đã lưu phiếu ${saved.submissionCode}.`, type: "success" });
      }
    } catch (err) {
      openSnackbar({ text: err?.message || "Chưa lưu được phiếu eForm", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const modalContent = (
    <>
      <div
        className="fixed left-0 right-0 bottom-0 z-[1100] bg-black/55 flex items-end sm:items-center justify-center pt-1 px-0 sm:p-4"
        style={{ top: headerOffset }}
        onClick={saving ? undefined : onClose}
      >
        <div
          className="eform-modal-shell w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl max-h-full flex flex-col shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex-shrink-0 px-3.5 py-2.5 border-b border-gray-200 flex items-center justify-between gap-2 bg-blue-600 text-white">
            <div className="min-w-0">
              {eform && (
                <div className="text-xs text-blue-100 truncate">
                  {eform.code ? `${eform.code} • ` : ""}
                  {eform.counterCode ? `Quầy ${eform.counterCode}` : ""}
                </div>
              )}
              <Text className="text-white font-bold text-base truncate">
                {schema?.formTitle || "Điền nhanh phiếu eForm"}
              </Text>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center flex-shrink-0"
              aria-label="Đóng biểu mẫu"
            >
              <Icon icon="zi-close" size={18} />
            </button>
          </div>

          {loadingMeta ? (
            <div className="p-6 text-center text-base text-gray-600">Đang tải biểu mẫu…</div>
          ) : metaError || !schema ? (
            <div className="p-6 space-y-3">
              <div className="text-base text-red-600" role="alert">
                {metaError || "Thủ tục này chưa hỗ trợ điền trực tuyến."}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[44px] bg-gray-200 text-gray-800 rounded-xl font-semibold text-base"
              >
                Đóng
              </button>
            </div>
          ) : (
            <form onSubmit={handleSave} noValidate className="eform-modal-form flex flex-col flex-1 min-h-0">
              <div className="eform-modal-body flex-1 p-4 overflow-y-auto overscroll-contain space-y-3">
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-900 leading-relaxed">
                  <strong>Bản khai rút gọn:</strong> Hệ thống điền sẵn các mục cốt lõi lên PDF; các dòng còn trống sẽ bổ sung khi làm thủ tục tại quầy hoặc điền tay sau khi in.
                </div>
                {/* Thanh thao tác nhanh */}
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-blue-50 border border-blue-100 rounded-xl">
                  {sampleValues ? (
                    <button
                      type="button"
                      onClick={handleAutoSample}
                      className="min-h-[44px] px-3 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg whitespace-nowrap active:opacity-80"
                    >
                      Điền nhanh ví dụ
                    </button>
                  ) : (
                    <span className="text-sm text-blue-900 font-medium">
                      Điền thông tin tờ khai
                    </span>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenPreview}
                      className="min-h-[44px] px-3 py-2 bg-white border border-blue-200 text-blue-700 text-sm font-semibold rounded-lg whitespace-nowrap inline-flex items-center gap-1"
                    >
                      <Icon icon="zi-file" size={15} />
                      <span>Xem trước PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearValues}
                      className="min-h-[44px] px-3 py-2 text-gray-700 text-sm font-medium whitespace-nowrap"
                    >
                      Xóa
                    </button>
                  </div>
                </div>

                <EformFieldList
                  fields={schema.fields}
                  values={values}
                  errors={errors}
                  onChange={setFieldValue}
                  idPrefix="quick-eform"
                  disabled={saving}
                />
              </div>

              <div className="flex-shrink-0 p-3 eform-modal-footer border-t border-gray-200 bg-gray-50 flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="min-h-[46px] px-3.5 bg-gray-200 text-gray-800 font-semibold text-base rounded-xl whitespace-nowrap flex-shrink-0"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 min-w-0 min-h-[46px] px-3 py-2 bg-blue-600 text-white font-bold text-base leading-snug rounded-xl flex items-center justify-center gap-1.5 text-center disabled:opacity-60"
                >
                  <Icon icon="zi-check-circle" size={18} className="flex-shrink-0" />
                  <span>{saving ? "Đang lưu..." : "Lưu & Gắn lịch"}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <EformPreviewModal submission={draftPreview} onClose={() => setDraftPreview(null)} />
    </>
  );

  return typeof document !== "undefined" ? createPortal(modalContent, document.body) : modalContent;
}
