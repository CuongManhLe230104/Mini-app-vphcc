import { useApiResource } from "../components/use-api-resource";
import RemoteState, { Pagination } from "../components/remote-state";
import { useNavigate, useParams } from "react-router-dom";
import { Box, Header, Icon, Page, Text } from "zmp-ui";

import { openServicePortal } from "../services/zalo";
import { useZaloAction } from "../components/use-zalo-action";
import { isEformEnabled } from "../features/flags";
import { buildQueueBookingUrl, getPdfFiles } from "../features/eforms/helpers";

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex gap-3 py-3 border-b border-gray-100 last:border-0">
      <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
        <Icon icon={icon} className="text-blue-600" size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <Text className="text-gray-400 text-xs mb-0.5">{label}</Text>
        <Text className="text-gray-800 text-sm font-medium">{value}</Text>
      </div>
    </div>
  );
}

function ProcedureDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const resource = useApiResource(`/procedures/${encodeURIComponent(id)}`);
  const proc = resource.data;
  const runZaloAction = useZaloAction();
  const eformEnabled = isEformEnabled();
  if (!proc) return <Page className="bg-gray-50 page-with-header"><Header title="Chi tiết thủ tục" /><RemoteState {...resource} empty /></Page>;

  return (
    <Page className="bg-gray-50 page-with-header">
      <Header title="Chi tiết thủ tục" />

      <div className="pb-8 pt-2">
        {/* Tiêu đề */}
        <Box className="mx-4 bg-white rounded-2xl shadow-sm p-4 mb-3">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <Icon icon="zi-list-1" className="text-blue-600" size={24} />
            </div>
            <div className="flex-1 min-w-0">
              <Text className="text-gray-800 font-bold text-lg leading-snug">
                {proc.name}
              </Text>
              {proc.code && (
                <Text className="text-gray-400 text-xs mt-1">Mã: {proc.code}</Text>
              )}
            </div>
          </div>
        </Box>

        {/* Thông tin tóm tắt */}
        <Box className="mx-4 bg-white rounded-2xl shadow-sm p-4 mb-3">
          <Text className="text-gray-800 font-semibold text-base mb-2">
            Thông tin chung
          </Text>
          <InfoRow icon="zi-home" label="Cơ quan thực hiện" value={proc.authority} />
          <InfoRow icon="zi-clock-1" label="Thời hạn giải quyết" value={proc.deadline} />
          <InfoRow icon="zi-star" label="Lệ phí" value={proc.fee} />
        </Box>

        {/* Thành phần hồ sơ */}
        <Box className="mx-4 bg-white rounded-2xl shadow-sm p-4 mb-3">
          <Text className="text-gray-800 font-semibold text-base mb-3">
            Thành phần hồ sơ
          </Text>
          <div className="space-y-2.5">
            {(Array.isArray(proc.components) ? proc.components : []).map((comp, idx) => (
              <div key={idx} className="flex items-start gap-2.5">
                <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Text className="text-white text-xs font-bold">{idx + 1}</Text>
                </div>
                <Text className="text-gray-700 text-sm leading-relaxed flex-1">
                  {comp}
                </Text>
              </div>
            ))}
          </div>
        </Box>

        {/* Cách nộp / Mục đích thực hiện */}
        <Box className="mx-4 bg-white rounded-2xl shadow-sm p-4 mb-3">
          <Text className="text-gray-800 font-semibold text-base mb-2">
            Nhiệm vụ / Mục đích thực hiện
          </Text>
          <Text className="text-gray-700 text-sm leading-relaxed">
            {proc.submission}
          </Text>
        </Box>

        {/* Nút nộp hồ sơ trực tuyến & Biểu mẫu eForm PDF + Đặt lịch */}
        {eformEnabled && proc.eform && (
          <Box className="mx-4 bg-white rounded-2xl shadow-sm p-4 mb-3 border border-purple-100 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <Text className="text-gray-900 font-bold text-base">
                Biểu mẫu eForm & Đặt lịch
              </Text>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 whitespace-nowrap">
                {getPdfFiles(proc.eform).length} bản PDF
              </span>
            </div>
            <Text className="text-gray-600 text-sm leading-relaxed">
              {proc.eform.supportsInteractive
                ? "Hỗ trợ điền trực tuyến phiếu eForm, tải bản PDF và đính kèm ngay khi đặt lịch đến Quầy " + (proc.counterCode || "") + "."
                : proc.eform.hasForm
                ? "Xem mẫu PDF trống và ví dụ điền sẵn trước khi đến làm thủ tục hoặc đặt lịch."
                : "Thủ tục Chứng thực không yêu cầu tờ khai riêng. Bấm xem hướng dẫn hoặc đặt lịch đến Trung tâm."}
            </Text>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => navigate(`/eforms/${proc.eform.stt}`)}
                className="min-w-0 min-h-[44px] bg-purple-50 border border-purple-200 text-purple-800 font-semibold text-sm leading-tight py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-center"
              >
                <Icon icon="zi-file" size={16} className="flex-shrink-0" />
                <span>Xem PDF mẫu</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = proc.eform.supportsInteractive
                    ? `/eforms/${proc.eform.stt}?fill=1`
                    : buildQueueBookingUrl({
                        fieldSlug: proc.field?.slug,
                        procedureId: proc.id,
                      });
                  navigate(target);
                }}
                className="min-w-0 min-h-[44px] bg-teal-600 text-white font-semibold text-sm leading-tight py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-center"
              >
                <Icon icon="zi-calendar" size={16} className="flex-shrink-0" />
                <span>{proc.eform.supportsInteractive ? "Điền & Đặt lịch" : "Đặt lịch ngay"}</span>
              </button>
            </div>
          </Box>
        )}

        <Box className="mx-4 bg-white rounded-2xl shadow-sm p-4 mb-3">
          {proc.sourceUrl ? (
            <button
              type="button"
              className="w-full bg-blue-600 text-white font-semibold py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 active:opacity-80"
              style={{ minHeight: 48 }}
              onClick={() => runZaloAction(() => openServicePortal(proc.sourceUrl))}
            >
              <Icon icon="zi-send-solid" size={18} />
              <span>Nộp hồ sơ trên Cổng Dịch vụ công Quốc gia</span>
            </button>
          ) : (
            <Text className="text-amber-800 mb-2">
              Thông tin chưa có đủ nguồn hoặc ngày rà soát. Vui lòng xác nhận với trung tâm trước khi thực hiện.
            </Text>
          )}
          {proc.reviewDate && (
            <Text className="text-gray-400 text-xs mt-2.5 text-center">
              Ngày rà soát: {new Date(proc.reviewDate).toLocaleDateString("vi-VN")}
            </Text>
          )}
        </Box>

        {/* Văn bản niêm yết công khai liên quan (Mốc NY3) */}
        {Array.isArray(proc.noticeLinks) && proc.noticeLinks.length > 0 && (
          <Box className="mx-4 bg-white rounded-2xl shadow-sm p-4 mb-3">
            <Text className="text-gray-800 font-semibold text-base mb-1">
              Văn bản niêm yết công khai liên quan ({proc.noticeLinks.length})
            </Text>
            <Text className="text-gray-500 text-xs mb-3">
              Quyết định công bố hoặc quy trình giải quyết dẫn chiếu thủ tục này:
            </Text>
            <div className="space-y-2.5">
              {proc.noticeLinks.map((lnk) => {
                const n = lnk.notice;
                if (!n) return null;
                const firstDoc =
                  Array.isArray(n.documents) && n.documents.length > 0
                    ? n.documents[0]
                    : null;
                return (
                  <div
                    key={lnk.id || n.id}
                    className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      {n.legalDocumentNumber && (
                        <span className="text-xs font-mono font-bold bg-blue-600 text-white px-2 py-0.5 rounded">
                          {n.legalDocumentNumber}
                        </span>
                      )}
                      {n.citedDateText && (
                        <span className="text-xs text-gray-500">
                          ({n.citedDateText})
                        </span>
                      )}
                    </div>
                    <Text className="text-gray-900 font-semibold text-sm leading-snug mb-2">
                      {n.title}
                    </Text>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/notices/${n.id}`)}
                        className="flex-1 bg-white border border-blue-200 text-blue-700 font-semibold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1 active:opacity-75"
                        style={{ minHeight: 44 }}
                      >
                        <Icon icon="zi-info-circle" size={14} />
                        <span>Chi tiết niêm yết</span>
                      </button>
                      {firstDoc?.fileUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            runZaloAction(() =>
                              openServicePortal(firstDoc.fileUrl)
                            )
                          }
                          className="flex-1 bg-blue-600 text-white font-semibold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1 active:opacity-80"
                          style={{ minHeight: 44 }}
                        >
                          <Icon icon="zi-share-external-1" size={14} />
                          <span>Mở văn bản PDF</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Box>
        )}
      </div>
    </Page>
  );
}

export default ProcedureDetailPage;

