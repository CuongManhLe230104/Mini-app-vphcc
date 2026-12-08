import { Icon } from "zmp-ui";
import { getPdfFiles } from "../helpers";
import { getInteractiveSchema } from "../schemas";

function shortenLabel(text, maxLen = 36) {
  const s = String(text || "").trim();
  return s.length > maxLen ? `${s.slice(0, maxLen - 1)}…` : s;
}

/**
 * Khối chọn, điền nhanh hoặc đính kèm phiếu eForm ở Bước 1 của luồng Đặt lịch hẹn.
 * Hoàn toàn không phụ thuộc src/mocks/ — đọc metadata thủ tục từ API /queue/catalog.
 */
export default function QueueEformSection({
  attachedEform,
  selectedProcedure,
  selectedCounter,
  matchingDrafts,
  fieldInteractiveProcs,
  submissionsError,
  onRetrySubmissions,
  onSelectProcedure,
  onAttachDraft,
  onDetachEform,
  onPreviewSubmission,
  onOpenQuickFill,
  onOpenEformCatalog,
  onOpenEformDetail,
}) {
  const selectedSchema = selectedProcedure?.stt ? getInteractiveSchema(selectedProcedure.stt) : null;
  const pdfCount =
    typeof selectedProcedure?.pdfCount === "number"
      ? selectedProcedure.pdfCount
      : getPdfFiles(selectedProcedure).length;

  return (
    <div className="p-3.5 bg-teal-50/70 border border-teal-200 rounded-xl space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-teal-900 uppercase">
          Phiếu eForm hỗ trợ khai trước
        </span>
        <button
          type="button"
          onClick={onOpenEformCatalog}
          className="min-h-[44px] px-2 text-sm text-blue-700 font-semibold underline flex items-center"
        >
          Kho eForm
        </button>
      </div>

      {submissionsError && (
        <div
          role="alert"
          className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-900 flex items-center justify-between gap-2"
        >
          <span>{submissionsError}</span>
          <button
            type="button"
            onClick={onRetrySubmissions}
            className="min-h-[44px] px-3 text-sm font-semibold text-blue-700 whitespace-nowrap"
          >
            Thử lại
          </button>
        </div>
      )}

      {attachedEform ? (
        <div className="p-3 bg-white border border-teal-300 rounded-xl space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono font-bold text-teal-800">
              {attachedEform.submissionCode}
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-green-100 text-green-800">
              Sẽ đính kèm lịch hẹn
            </span>
          </div>
          <div className="text-base font-bold text-gray-900">{attachedEform.formTitle}</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onPreviewSubmission(attachedEform)}
              className="min-h-[44px] px-3 bg-blue-50 text-blue-700 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Icon icon="zi-file" size={16} />
              <span>Xem PDF</span>
            </button>
            <button
              type="button"
              onClick={onDetachEform}
              className="min-h-[44px] px-3 bg-gray-100 text-gray-700 rounded-xl text-sm font-semibold whitespace-nowrap"
            >
              Gỡ phiếu
            </button>
          </div>
        </div>
      ) : selectedProcedure?.supportsInteractive && selectedProcedure?.stt ? (
        <div className="space-y-2">
          <div className="text-sm text-teal-900 leading-relaxed">
            Hỗ trợ điền trước{" "}
            <strong>{selectedProcedure.shortName || selectedSchema?.shortName || selectedProcedure.name}</strong> để Quầy{" "}
            {selectedCounter?.code} tiếp nhận nhanh hơn.
          </div>

          {matchingDrafts.length > 0 && (
            <div className="space-y-1.5">
              {matchingDrafts.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onAttachDraft(d)}
                  className="w-full min-h-[44px] p-2.5 bg-white border border-teal-200 rounded-lg text-left flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-bold text-blue-700">
                      {d.submissionCode}
                    </div>
                    <div className="text-sm text-gray-700 truncate">{d.formTitle}</div>
                  </div>
                  <span className="flex-shrink-0 text-sm font-bold text-teal-700 whitespace-nowrap">
                    Chọn phiếu
                  </span>
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              onOpenQuickFill({
                stt: selectedProcedure.stt,
                procedureId: selectedProcedure.id,
                eformMeta: selectedProcedure,
              })
            }
            className="w-full min-h-[46px] px-3 bg-teal-600 text-white rounded-xl text-base font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Icon icon="zi-edit-text" size={18} />
            <span>Điền nhanh phiếu eForm</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenEformDetail(selectedProcedure.stt)}
            className="w-full min-h-[44px] text-sm font-semibold text-teal-800 underline text-center whitespace-nowrap"
          >
            Xem PDF mẫu gốc
          </button>
        </div>
      ) : selectedProcedure?.stt ? (
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-gray-700">
            {selectedProcedure.hasForm
              ? `Đã có ${pdfCount} bản PDF mẫu.`
              : "Thủ tục này không yêu cầu tờ khai riêng."}
          </span>
          <button
            type="button"
            onClick={() => onOpenEformDetail(selectedProcedure.stt)}
            className="flex-shrink-0 min-h-[44px] px-3.5 bg-white border border-teal-200 text-teal-800 rounded-xl text-sm font-semibold whitespace-nowrap"
          >
            Xem PDF
          </button>
        </div>
      ) : fieldInteractiveProcs.length > 0 ? (
        <div className="space-y-2">
          <div className="text-sm text-teal-900">
            Chọn nhanh thủ tục có sẵn phiếu eForm điền trực tuyến:
          </div>
          <div className="flex flex-wrap gap-2">
            {fieldInteractiveProcs.map((p) => {
              const label =
                p.shortName || getInteractiveSchema(p.stt)?.shortName || shortenLabel(p.name);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProcedure(p.id)}
                  className="min-h-[44px] px-3.5 py-2 bg-white border border-teal-300 text-teal-800 rounded-lg text-sm font-semibold whitespace-nowrap"
                >
                  + {label}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="text-sm text-gray-700">
          Bạn có thể xem mẫu PDF các thủ tục trong Kho phiếu eForm.
        </div>
      )}
    </div>
  );
}
