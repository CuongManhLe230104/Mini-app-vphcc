import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, Text, useSnackbar } from "zmp-ui";
import { useHeaderOffset } from "../../../components/use-header-offset";
import { useZaloAction } from "../../../components/use-zalo-action";
import { isMockApiActive } from "../../../services/api";
import { openServicePortal } from "../../../services/zalo";
import { getPrimaryPdf } from "../helpers";
import { getInteractiveSchema } from "../schemas";

const pdfWorkerUrl = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).href;
const ZOOM_STEPS = [1, 1.25, 1.5, 1.8];

function PdfCanvasPage({ pdfDoc, pageNumber, totalPages, baseWidth, zoom }) {
  const canvasRef = useRef(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let renderTask = null;

    async function renderPage() {
      const canvas = canvasRef.current;
      if (!canvas || !pdfDoc || baseWidth <= 0) return;
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const unscaled = page.getViewport({ scale: 1 });
        const targetCssWidth = Math.max(220, baseWidth * zoom);
        const cssScale = targetCssWidth / unscaled.width;
        const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2.2) : 1;

        const cssViewport = page.getViewport({ scale: cssScale });
        const renderViewport = page.getViewport({ scale: cssScale * dpr });

        canvas.width = Math.ceil(renderViewport.width);
        canvas.height = Math.ceil(renderViewport.height);
        canvas.style.width = `${Math.floor(cssViewport.width)}px`;
        canvas.style.height = `${Math.floor(cssViewport.height)}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        renderTask = page.render({ canvasContext: ctx, viewport: renderViewport });
        await renderTask.promise;
        if (!cancelled) setRendered(true);
      } catch (err) {
        if (err?.name !== "RenderingCancelledException" && !cancelled) {
          setRendered(true);
        }
      }
    }

    setRendered(false);
    renderPage();

    return () => {
      cancelled = true;
      if (renderTask && typeof renderTask.cancel === "function") {
        try {
          renderTask.cancel();
        } catch {
          // Bỏ qua lỗi hủy tác vụ vẽ cũ
        }
      }
    };
  }, [pdfDoc, pageNumber, baseWidth, zoom]);

  return (
    <div className="bg-white border border-gray-300 rounded-lg shadow-sm overflow-hidden inline-block min-w-full">
      <div className="px-3 py-1.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between text-xs font-semibold text-gray-600">
        <span>
          Trang {pageNumber} / {totalPages}
        </span>
        {!rendered && <span className="text-blue-600">Đang hiển thị...</span>}
      </div>
      <div className="bg-white flex justify-center">
        <canvas ref={canvasRef} className="block max-w-none" />
      </div>
    </div>
  );
}

/**
 * Hộp thoại xem trước trực tiếp các trang PDF đã điền thông tin & xuất file tải/chia sẻ để in.
 * Tải lười (dynamic import) cả pdf-lib lẫn pdfjs-dist để không phình gói bundle chính.
 */
export default function EformPreviewModal({ submission, onClose, onBookWithEform }) {
  const runZaloAction = useZaloAction();
  const { openSnackbar } = useSnackbar();

  const viewportWrapRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(340);
  const [zoomIdx, setZoomIdx] = useState(0);
  const [pdfBytes, setPdfBytes] = useState(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [renderError, setRenderError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const headerOffset = useHeaderOffset(Boolean(submission));

  const isDraft = Boolean(submission?.isDraft);
  const mockMode = isMockApiActive();
  const schema = getInteractiveSchema(submission?.stt);
  const fields = schema?.fields || [];
  const samplePdf = getPrimaryPdf(submission, "filled");

  const submissionKey = useMemo(() => {
    if (!submission) return "";
    return JSON.stringify({
      stt: submission.stt,
      code: submission.submissionCode,
      values: submission.values || {},
      mockMode,
    });
  }, [submission, mockMode]);

  useEffect(() => {
    const el = viewportWrapRef.current;
    if (!el) return undefined;

    const measure = () => {
      const w = el.clientWidth;
      if (w > 40) setContainerWidth(Math.max(240, w - 24));
    };
    measure();

    if (typeof ResizeObserver !== "undefined") {
      const obs = new ResizeObserver(measure);
      obs.observe(el);
      return () => obs.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [submissionKey]);

  useEffect(() => {
    if (!submission) return undefined;
    let cancelled = false;
    let loadingTask = null;
    let activeDoc = null;

    setZoomIdx(0);
    setPdfBytes(null);
    setPdfDoc(null);
    setNumPages(0);
    setRenderError("");
    setLoadingPdf(true);

    async function buildAndLoadPdf() {
      let generatedBytes = null;
      try {
        const { generateFilledEformPdfBytes } = await import("../../../services/pdf/eform-pdf");
        if (cancelled) return;
        generatedBytes = await generateFilledEformPdfBytes(submission, { isMockData: mockMode });
        if (cancelled) return;
        setPdfBytes(generatedBytes);
      } catch (err) {
        if (!cancelled) {
          setRenderError(err?.message || "Chưa tạo được tệp PDF.");
          setLoadingPdf(false);
        }
        return;
      }

      try {
        const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
        if (cancelled) return;
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
        }
        loadingTask = pdfjsLib.getDocument({ data: generatedBytes.slice() });
        activeDoc = await loadingTask.promise;
        if (cancelled) {
          if (activeDoc && typeof activeDoc.destroy === "function") activeDoc.destroy();
          return;
        }
        setPdfDoc(activeDoc);
        setNumPages(activeDoc.numPages || 0);
        setLoadingPdf(false);
      } catch {
        if (!cancelled) {
          setRenderError(
            "Trình duyệt hiện chưa hỗ trợ hiển thị trang PDF trực tiếp. Bạn vẫn có thể tải hoặc mở bản PDF gốc bên dưới.",
          );
          setLoadingPdf(false);
        }
      }
    }

    buildAndLoadPdf();

    return () => {
      cancelled = true;
      if (loadingTask && typeof loadingTask.destroy === "function") {
        try {
          loadingTask.destroy();
        } catch {
          // Bỏ qua lỗi khi đóng sớm
        }
      }
      if (activeDoc && typeof activeDoc.destroy === "function") {
        try {
          activeDoc.destroy();
        } catch {
          // Bỏ qua lỗi khi đóng sớm
        }
      }
    };
  }, [submissionKey]);

  if (!submission) return null;

  const zoom = ZOOM_STEPS[zoomIdx] || 1;

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const { downloadFilledEformPdf } = await import("../../../services/pdf/eform-pdf");
      const res = await downloadFilledEformPdf(submission, {
        pdfBytes: pdfBytes || undefined,
        isMockData: mockMode,
      });
      const msg =
        res.mode === "share"
          ? `Đã mở hộp chia sẻ/lưu tệp ${res.filename}`
          : `Đã tạo và tải xuống ${res.filename}`;
      openSnackbar({ text: msg, type: "success" });
    } catch (err) {
      openSnackbar({ text: err?.message || "Chưa xuất được tệp PDF", type: "error" });
    } finally {
      setDownloading(false);
    }
  };

  const fallbackRows =
    fields.length > 0
      ? fields.map((f, idx) => ({
          key: f.key,
          label: `${idx + 1}. ${f.label}`,
          val: String(submission.values?.[f.key] ?? "").trim() || "—",
        }))
      : Object.entries(submission.values || {}).map(([key, val], idx) => ({
          key,
          label: `${idx + 1}. ${key}`,
          val: String(val ?? "").trim() || "—",
        }));

  const modalContent = (
    <div
      className="fixed left-0 right-0 bottom-0 z-[1200] bg-black/60 flex items-end sm:items-center justify-center pt-1 px-0 sm:p-4"
      style={{ top: headerOffset }}
      onClick={onClose}
    >
      <div
        className="eform-modal-shell w-full max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl max-h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header modal */}
        <div className="flex-shrink-0 px-3.5 py-2.5 border-b border-gray-200 flex items-center justify-between gap-2 bg-blue-50">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-mono font-bold text-blue-700 truncate">
                {isDraft ? "Bản xem trước (chưa lưu)" : `Mã: ${submission.submissionCode}`}
              </span>
              {submission.status === "ATTACHED" && (
                <span className="flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-800">
                  Đã gắn lịch
                </span>
              )}
            </div>
            <Text className="text-gray-900 font-bold text-base truncate">
              Xem trước bản PDF đã điền
            </Text>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-white text-gray-600 flex items-center justify-center flex-shrink-0 border border-gray-200 active:opacity-75"
            aria-label="Đóng xem trước"
          >
            <Icon icon="zi-close" size={18} />
          </button>
        </div>

        {/* Thanh công cụ zoom & số trang */}
        <div className="flex-shrink-0 px-3 py-1.5 border-b border-gray-200 bg-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 text-sm text-gray-700 font-semibold truncate">
            <Icon icon="zi-file" size={16} className="text-blue-600 flex-shrink-0" />
            <span className="truncate">
              {numPages > 0 ? `Mẫu PDF • ${numPages} trang` : "Biểu mẫu PDF"}
            </span>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              type="button"
              disabled={zoomIdx <= 0 || !pdfDoc}
              onClick={() => setZoomIdx((i) => Math.max(0, i - 1))}
              className="min-h-[44px] min-w-[44px] rounded-lg border border-gray-200 bg-gray-50 text-gray-700 flex items-center justify-center disabled:opacity-40 active:opacity-75"
              aria-label="Thu nhỏ trang PDF"
            >
              <Icon icon="zi-minus-circle" size={18} />
            </button>
            <span className="min-w-[44px] text-center text-sm font-mono font-bold text-gray-700">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              disabled={zoomIdx >= ZOOM_STEPS.length - 1 || !pdfDoc}
              onClick={() => setZoomIdx((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))}
              className="min-h-[44px] min-w-[44px] rounded-lg border border-gray-200 bg-gray-50 text-gray-700 flex items-center justify-center disabled:opacity-40 active:opacity-75"
              aria-label="Phóng to trang PDF"
            >
              <Icon icon="zi-plus-circle" size={18} />
            </button>
          </div>
        </div>

        {/* Vùng hiển thị trang PDF thật bằng canvas hoặc fallback */}
        <div
          ref={viewportWrapRef}
          className="eform-modal-body flex-1 p-3 bg-gray-200 overflow-auto overscroll-contain space-y-3"
        >
          {loadingPdf && (
            <div className="bg-white rounded-xl p-6 border border-gray-200 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <div className="text-sm font-semibold text-gray-700">
                Đang điền dữ liệu lên biểu mẫu PDF...
              </div>
            </div>
          )}

          {!loadingPdf && pdfDoc && numPages > 0 && (
            <div className="space-y-3">
              <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 leading-relaxed">
                <strong>Lưu ý:</strong> Đây là bản khai rút gọn các trường cốt lõi để đối chiếu nhanh tại quầy; các mục còn trống trên mẫu gốc sẽ được bổ sung khi nộp hồ sơ hoặc điền tay sau khi in.
              </div>
              {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => (
                <PdfCanvasPage
                  key={pageNum}
                  pdfDoc={pdfDoc}
                  pageNumber={pageNum}
                  totalPages={numPages}
                  baseWidth={containerWidth}
                  zoom={zoom}
                />
              ))}
            </div>
          )}

          {!loadingPdf && renderError && (
            <div className="bg-white border border-gray-300 rounded-xl p-4 space-y-3 text-gray-900">
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
                {renderError}
              </div>
              <div className="space-y-2">
                {fallbackRows.map((row) => (
                  <div
                    key={row.key}
                    className="text-sm border-b border-dashed border-gray-200 pb-1.5 last:border-0"
                  >
                    <div className="text-gray-600">{row.label}:</div>
                    <div className="font-bold text-blue-800 mt-0.5 text-base whitespace-pre-wrap leading-snug">
                      {row.val}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer thao tác */}
        <div className="flex-shrink-0 p-3 eform-modal-footer border-t border-gray-200 bg-white space-y-2">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPdf}
            className="w-full min-h-[46px] px-3 py-2 bg-blue-600 disabled:bg-blue-400 text-white font-bold text-base leading-snug rounded-xl flex items-center justify-center gap-2 text-center active:opacity-85"
          >
            <Icon icon="zi-download" size={18} className="flex-shrink-0" />
            <span>
              {downloading ? "Đang xuất file PDF..." : "Tải bản PDF đã điền (.pdf)"}
            </span>
          </button>

          {!isDraft && submission.status === "DRAFT_READY" && typeof onBookWithEform === "function" && (
            <button
              type="button"
              onClick={() => onBookWithEform(submission)}
              className="w-full min-h-[44px] px-3 py-2 bg-teal-600 text-white font-bold text-base leading-snug rounded-xl flex items-center justify-center gap-2 text-center active:opacity-85"
            >
              <Icon icon="zi-calendar" size={18} className="flex-shrink-0" />
              <span>Đặt lịch với phiếu này</span>
            </button>
          )}

          {samplePdf?.fileUrl ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => runZaloAction(() => openServicePortal(samplePdf.fileUrl))}
                className="min-w-0 min-h-[44px] px-2.5 py-2 bg-gray-100 text-gray-800 font-semibold text-sm leading-tight rounded-xl flex items-center justify-center gap-1.5 text-center active:opacity-80"
              >
                <Icon icon="zi-share-external-1" size={16} className="flex-shrink-0" />
                <span>PDF mẫu gốc</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-w-0 min-h-[44px] px-2.5 py-2 bg-gray-200 text-gray-800 font-semibold text-sm rounded-xl flex items-center justify-center text-center active:opacity-80"
              >
                <span>Đóng</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] px-4 bg-gray-200 text-gray-800 font-semibold text-base rounded-xl text-center"
            >
              Đóng
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modalContent, document.body) : modalContent;
}
