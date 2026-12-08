import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Box, Header, Icon, Page, Text, useSnackbar } from "zmp-ui";
import MockModeBanner from "../components/mock-mode-banner";
import RemoteState from "../components/remote-state";
import { useApiResource } from "../components/use-api-resource";
import { useZaloAction } from "../components/use-zalo-action";
import EformFieldList from "../features/eforms/components/eform-field-list";
import EformPreviewModal from "../features/eforms/components/eform-preview-modal";
import EformUnderDevelopment from "../features/eforms/components/eform-under-development";
import {
  buildQueueBookingUrl,
  createDraftPreviewSubmission,
  getPdfFiles,
} from "../features/eforms/helpers";
import { getInteractiveSchema } from "../features/eforms/schemas";
import { useEformForm } from "../features/eforms/use-eform-form";
import { isEformEnabled } from "../features/flags";
import { isMockApiActive } from "../services/api";
import { authedApi } from "../services/api/citizen-auth";
import { openServicePortal } from "../services/zalo";

function EformDetailContent() {
  const { stt } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const runZaloAction = useZaloAction();
  const { openSnackbar } = useSnackbar();

  const resource = useApiResource(`/eforms/${encodeURIComponent(stt)}`);
  const eform = resource.data;
  const schema = getInteractiveSchema(eform?.stt || stt);
  const mockMode = isMockApiActive();

  const [activePreviewFileId, setActivePreviewFileId] = useState("");
  const [showRefPdfs, setShowRefPdfs] = useState(() => !getInteractiveSchema(stt));
  const [saving, setSaving] = useState(false);
  const [previewSubmission, setPreviewSubmission] = useState(null);

  const { values, errors, setFieldValue, clearValues, applySampleValues, validate } = useEformForm(
    schema,
    stt,
  );

  useEffect(() => {
    setShowRefPdfs(!getInteractiveSchema(stt));
    setActivePreviewFileId("");
  }, [stt]);

  useEffect(() => {
    if (!eform || searchParams.get("fill") !== "1" || !schema) return undefined;
    const timer = setTimeout(() => {
      const el = document.getElementById("eform-interactive-section");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
    return () => clearTimeout(timer);
  }, [eform, searchParams, schema]);

  if (!eform) {
    return (
      <Page className="bg-gray-50 page-with-header">
        <Header title="Chi tiết phiếu eForm" showBackIcon />
        <RemoteState {...resource} empty />
      </Page>
    );
  }

  const pdfFiles = getPdfFiles(eform);
  const sampleValues = mockMode ? eform.sampleValues || null : null;

  const branchGroups = [];
  const branchMap = new Map();
  for (const f of pdfFiles) {
    const key = f.branch || "main";
    if (!branchMap.has(key)) {
      const grp = { key, title: f.branchLabel || "Biểu mẫu PDF", files: [] };
      branchMap.set(key, grp);
      branchGroups.push(grp);
    }
    branchMap.get(key).files.push(f);
  }

  const handleAutoSample = () => {
    if (!sampleValues) return;
    applySampleValues(sampleValues);
    openSnackbar({ text: "Đã điền sẵn dữ liệu mẫu ví dụ.", type: "success" });
  };

  const handleOpenLivePdfPreview = () => {
    if (!validate({ allowIncomplete: true }).valid) {
      openSnackbar({ text: "Vui lòng kiểm tra các mục chưa hợp lệ trước khi xem PDF.", type: "error" });
      return;
    }
    const preview = createDraftPreviewSubmission(eform, schema, values);
    if (preview) setPreviewSubmission(preview);
  };

  const submitEform = async (goToBooking) => {
    if (!schema || saving) return;
    const check = validate();
    if (!check.valid) {
      openSnackbar({ text: "Vui lòng kiểm tra các mục được đánh dấu.", type: "error" });
      return;
    }
    setSaving(true);
    try {
      const saved = await authedApi.post("/eforms/submissions", {
        stt: eform.stt,
        procedureId: eform.id,
        values,
      });
      if (goToBooking) {
        openSnackbar({ text: `Đã lưu phiếu ${saved.submissionCode}, chọn ngày giờ hẹn...`, type: "success" });
        navigate(
          buildQueueBookingUrl({
            fieldSlug: eform.fieldSlug,
            procedureId: eform.id,
            submissionId: saved.id,
            step: 2,
          }),
        );
      } else {
        setPreviewSubmission(saved);
        openSnackbar({ text: `Đã lưu phiếu ${saved.submissionCode} vào Phiếu của tôi.`, type: "success" });
      }
    } catch (err) {
      openSnackbar({ text: err?.message || "Chưa lưu được phiếu eForm", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const renderPdfCards = () => (
    <div className="space-y-2.5 pt-2">
      {branchGroups.map((grp) => (
        <div key={grp.key} className="space-y-2">
          {branchGroups.length > 1 && (
            <div className="text-xs font-bold text-blue-800 bg-blue-50 px-3 py-1.5 rounded-lg">
              {grp.title}
            </div>
          )}

          {grp.files.map((file) => {
            const isOpenPreview = activePreviewFileId === file.fileId;
            const kindLabel =
              file.kind === "filled"
                ? "Mẫu ví dụ điền sẵn (PDF)"
                : file.kind === "blank"
                ? "Mẫu trống để in (PDF)"
                : "Hướng dẫn thủ tục (PDF)";
            const badgeCls =
              file.kind === "filled"
                ? "bg-green-100 text-green-800"
                : file.kind === "blank"
                ? "bg-blue-100 text-blue-800"
                : "bg-gray-100 text-gray-700";

            return (
              <div
                key={file.fileId}
                className="p-3 border border-gray-200 rounded-xl bg-gray-50/70 space-y-2"
              >
                <span className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded ${badgeCls}`}>
                  {kindLabel}
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setActivePreviewFileId(isOpenPreview ? "" : file.fileId)}
                    className={`min-w-0 min-h-[44px] px-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 border leading-tight text-center ${
                      isOpenPreview
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white text-blue-700 border-blue-200"
                    }`}
                  >
                    <Icon icon="zi-file" size={16} className="flex-shrink-0" />
                    <span>{isOpenPreview ? "Ẩn PDF" : "Xem nhanh"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => runZaloAction(() => openServicePortal(file.fileUrl))}
                    className="min-w-0 min-h-[44px] px-2.5 bg-white border border-gray-300 text-gray-800 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 leading-tight text-center"
                  >
                    <Icon icon="zi-share-external-1" size={16} className="flex-shrink-0" />
                    <span>Mở Drive</span>
                  </button>
                </div>

                {isOpenPreview && (
                  <div className="mt-2 border border-blue-200 rounded-xl overflow-hidden bg-white">
                    <iframe
                      src={file.previewUrl}
                      title={kindLabel}
                      className="w-full h-[55vh] min-h-[220px] max-h-[460px] border-0"
                      loading="lazy"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );

  return (
    <Page className="bg-gray-50 page-with-header">
      <Header title={`Phiếu eForm #${eform.stt}`} showBackIcon />

      <div className="pb-12 pt-1 space-y-3">
        <MockModeBanner />

        {/* 1. Thông tin tóm tắt */}
        <Box className="mx-4 bg-white rounded-2xl p-4 shadow-sm space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-blue-600 text-white whitespace-nowrap">
              #{eform.stt} • Quầy {eform.counterCode}
            </span>
            <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-gray-100 text-gray-700 whitespace-nowrap">
              Mã {eform.code}
            </span>
          </div>

          <Text className="text-gray-900 font-bold text-lg leading-snug">
            {eform.name}
          </Text>

          <Text className="text-gray-600 text-sm leading-relaxed">
            {eform.fieldLabel} • Căn cứ: {eform.legalBasis}
          </Text>
        </Box>

        {/* 2. Với mẫu hỗ trợ điền trực tuyến: Đưa phần điền phiếu lên trên cùng */}
        {schema ? (
          <Box
            id="eform-interactive-section"
            className="mx-4 bg-white rounded-2xl p-4 shadow-sm border border-teal-200 space-y-3"
          >
            <div>
              <span className="inline-block text-xs font-bold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 mb-1">
                Điền trước & Đặt lịch (Quầy {eform.counterCode})
              </span>
              <Text className="text-gray-900 font-bold text-base leading-snug">
                {schema.formTitle}
              </Text>
              <Text className="text-gray-600 text-sm mt-0.5 leading-relaxed">
                {schema.shortDescription}
              </Text>
            </div>

            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-900 leading-relaxed">
              <strong>Lưu ý bản khai rút gọn:</strong> Biểu mẫu trực tuyến hiện thu thập các thông tin cốt lõi để đối chiếu nhanh tại quầy. Các mục còn trống trên bản PDF sẽ được cán bộ hỗ trợ bổ sung khi tiếp nhận hồ sơ hoặc điền tay sau khi in.
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-blue-50 border border-blue-100 rounded-xl">
              {sampleValues ? (
                <button
                  type="button"
                  onClick={handleAutoSample}
                  className="min-h-[44px] px-3.5 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold whitespace-nowrap active:opacity-80"
                >
                  Điền nhanh ví dụ
                </button>
              ) : (
                <span className="text-sm font-medium text-blue-900">
                  Các mục có dấu * là bắt buộc
                </span>
              )}
              <button
                type="button"
                onClick={clearValues}
                className="min-h-[44px] px-3 py-2 text-gray-700 text-sm font-semibold whitespace-nowrap"
              >
                Xóa trắng
              </button>
            </div>

            <EformFieldList
              fields={schema.fields}
              values={values}
              errors={errors}
              onChange={setFieldValue}
              idPrefix="detail-eform"
              disabled={saving}
            />

            {/* Cụm nút toàn chiều rộng chuẩn mobile */}
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleOpenLivePdfPreview}
                className="w-full min-h-[46px] px-3 py-2 bg-white border border-blue-300 text-blue-700 rounded-xl font-semibold text-base leading-snug flex items-center justify-center gap-2 text-center active:opacity-80"
              >
                <Icon icon="zi-file" size={17} className="flex-shrink-0" />
                <span>Xem trước bản PDF đã điền</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => submitEform(true)}
                className="w-full min-h-[48px] px-3 py-2 bg-blue-600 text-white rounded-xl font-bold text-base leading-snug flex items-center justify-center gap-2 text-center disabled:opacity-60 active:opacity-85"
              >
                <Icon icon="zi-calendar" size={18} className="flex-shrink-0" />
                <span>{saving ? "Đang lưu..." : "Lưu phiếu & Đặt lịch hẹn"}</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => submitEform(false)}
                className="w-full min-h-[46px] px-3 py-2 bg-gray-100 text-gray-800 rounded-xl font-semibold text-base leading-snug flex items-center justify-center gap-1.5 text-center disabled:opacity-60"
              >
                <Icon icon="zi-check-circle" size={17} className="flex-shrink-0" />
                <span>Lưu vào Phiếu của tôi</span>
              </button>
            </div>
          </Box>
        ) : (
          /* Với các thủ tục chỉ tham khảo PDF: Nút đặt lịch nổi bật trước, PDF ở ngay bên dưới */
          <Box className="mx-4 bg-white rounded-2xl p-4 shadow-sm space-y-2.5">
            <Text className="text-gray-700 text-sm leading-relaxed">
              {eform.hasForm
                ? "Xem trước mẫu PDF trống hoặc bản ví dụ điền sẵn bên dưới, sau đó bấm Đặt lịch để nhận số gọi tại quầy."
                : "Thủ tục này không yêu cầu tờ khai riêng. Bạn có thể xem hướng dẫn PDF hoặc đặt lịch đến Trung tâm."}
            </Text>
            <button
              type="button"
              onClick={() =>
                navigate(
                  buildQueueBookingUrl({
                    fieldSlug: eform.fieldSlug,
                    procedureId: eform.id,
                  }),
                )
              }
              className="w-full min-h-[48px] px-3 py-2 bg-blue-600 text-white rounded-xl font-bold text-base leading-snug flex items-center justify-center gap-2 text-center active:opacity-85"
            >
              <Icon icon="zi-calendar" size={18} className="flex-shrink-0" />
              <span>Đặt lịch đến Quầy {eform.counterCode}</span>
            </button>
          </Box>
        )}

        {/* 3. Mẫu PDF tham khảo */}
        <Box className="mx-4 bg-white rounded-2xl p-4 shadow-sm">
          <button
            type="button"
            onClick={() => setShowRefPdfs((v) => !v)}
            className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left"
          >
            <div className="min-w-0">
              <Text className="text-gray-900 font-bold text-base">
                {schema
                  ? `Tham khảo mẫu PDF gốc (${pdfFiles.length} bản PDF)`
                  : `Biểu mẫu PDF tham khảo (${pdfFiles.length} bản PDF)`}
              </Text>
              <Text className="text-gray-500 text-xs">
                {showRefPdfs ? "Bấm để thu gọn" : "Bấm để xem mẫu trống & ví dụ điền sẵn"}
              </Text>
            </div>
            <Icon
              icon={showRefPdfs ? "zi-chevron-down" : "zi-chevron-right"}
              className="text-gray-500 flex-shrink-0"
              size={18}
            />
          </button>

          {showRefPdfs && renderPdfCards()}
        </Box>
      </div>

      <EformPreviewModal
        submission={previewSubmission}
        onClose={() => setPreviewSubmission(null)}
        onBookWithEform={(sub) => {
          setPreviewSubmission(null);
          navigate(
            buildQueueBookingUrl({
              fieldSlug: sub.fieldSlug,
              procedureId: sub.procedureId,
              submissionId: sub.id,
              step: 2,
            }),
          );
        }}
      />
    </Page>
  );
}

export default function EformDetailPage() {
  if (!isEformEnabled()) {
    return <EformUnderDevelopment title="Chi tiết phiếu eForm" />;
  }
  return <EformDetailContent />;
}
