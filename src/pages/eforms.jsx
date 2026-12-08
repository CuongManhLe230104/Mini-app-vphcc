import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Header, Icon, Input, Page, Text } from "zmp-ui";
import MockModeBanner from "../components/mock-mode-banner";
import RemoteState, { Pagination } from "../components/remote-state";
import { useApiResource } from "../components/use-api-resource";
import { useZaloAction } from "../components/use-zalo-action";
import EformPreviewModal from "../features/eforms/components/eform-preview-modal";
import EformUnderDevelopment from "../features/eforms/components/eform-under-development";
import { buildQueueBookingUrl, getPdfFiles } from "../features/eforms/helpers";
import { isEformEnabled } from "../features/flags";
import { authedApi } from "../services/api/citizen-auth";
import { openServicePortal } from "../services/zalo";

const PAGE_LIMIT = 20;

function EformsCatalogContent() {
  const navigate = useNavigate();
  const runZaloAction = useZaloAction();

  const [tab, setTab] = useState("catalog"); // "catalog" | "mine"
  const [search, setSearch] = useState("");
  const [activeField, setActiveField] = useState("all");
  const [interactiveOnly, setInteractiveOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [previewSubmission, setPreviewSubmission] = useState(null);

  const query = useMemo(() => {
    const p = new URLSearchParams({
      field: activeField,
      search: search.trim(),
      interactiveOnly: String(interactiveOnly),
      page: String(page),
      limit: String(PAGE_LIMIT),
    });
    return p.toString();
  }, [activeField, search, interactiveOnly, page]);

  const eformsRes = useApiResource(`/eforms?${query}`);
  const mineRes = useApiResource("/eforms/submissions/mine", { fetcher: authedApi.get });

  const items = eformsRes.data?.data || [];
  const fields = eformsRes.data?.fields || [];
  const summary = eformsRes.data?.summary || null;
  const totalCount = summary?.totalProcedures ?? eformsRes.data?.total;
  const interactiveCount = eformsRes.data?.interactiveCount;
  const totalPages = eformsRes.data?.totalPages || 0;
  const submissions = mineRes.data?.data || [];

  const handleBookWithSubmission = (sub) => {
    setPreviewSubmission(null);
    navigate(
      buildQueueBookingUrl({
        fieldSlug: sub.fieldSlug,
        procedureId: sub.procedureId,
        submissionId: sub.id,
        step: 2,
      }),
    );
  };

  return (
    <Page className="bg-gray-50 page-with-header">
      <Header title="Kho phiếu eForm (PDF)" showBackIcon />

      <div className="pb-24 pt-1">
        <MockModeBanner
          onReset={() => {
            setPage(1);
            eformsRes.reload();
            mineRes.reload();
          }}
        />

        {/* Thanh chuyển 2 Tab an toàn trên màn 320px, không cắt chữ */}
        <div className="mx-4 mt-2 mb-3 grid grid-cols-2 gap-1.5 bg-white p-1.5 rounded-xl shadow-sm">
          <button
            type="button"
            onClick={() => setTab("catalog")}
            className={`min-w-0 min-h-[44px] px-1.5 py-2 rounded-lg text-sm font-semibold leading-tight flex items-center justify-center gap-1 text-center transition-colors ${
              tab === "catalog" ? "bg-blue-600 text-white" : "text-gray-700"
            }`}
          >
            <Icon icon="zi-file" size={16} className="flex-shrink-0 hidden min-[360px]:inline-flex" />
            <span>
              {typeof totalCount === "number" ? `Mẫu (${totalCount})` : "Mẫu eForm"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("mine");
              mineRes.reload();
            }}
            className={`min-w-0 min-h-[44px] px-1.5 py-2 rounded-lg text-sm font-semibold leading-tight flex items-center justify-center gap-1 text-center transition-colors ${
              tab === "mine" ? "bg-blue-600 text-white" : "text-gray-700"
            }`}
          >
            <Icon icon="zi-edit-text" size={16} className="flex-shrink-0 hidden min-[360px]:inline-flex" />
            <span>Phiếu của tôi ({submissions.length})</span>
          </button>
        </div>

        {tab === "catalog" ? (
          <>
            {/* Ô tìm kiếm */}
            <Box className="mx-4 mb-2.5">
              <Input
                type="text"
                placeholder="Tìm tên thủ tục, số thứ tự hoặc mã..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                prefix={<Icon icon="zi-search" />}
                clearable
                onClear={() => {
                  setSearch("");
                  setPage(1);
                }}
              />
            </Box>

            {/* Thanh lọc ngang 1 hàng: Điền nhanh + lĩnh vực từ API */}
            <div className="flex items-center gap-2 px-4 mb-3 overflow-x-auto scrollbar-hide pb-1">
              <button
                type="button"
                onClick={() => {
                  setInteractiveOnly((v) => !v);
                  setPage(1);
                }}
                className={`flex-shrink-0 min-h-[44px] px-3.5 py-2 rounded-full text-sm font-bold inline-flex items-center gap-1.5 border whitespace-nowrap transition-colors ${
                  interactiveOnly
                    ? "bg-teal-600 text-white border-teal-600"
                    : "bg-teal-50 text-teal-800 border-teal-200"
                }`}
              >
                <Icon icon="zi-edit-text" size={15} />
                <span>
                  {typeof interactiveCount === "number"
                    ? `Điền nhanh (${interactiveCount})`
                    : "Điền nhanh"}
                </span>
              </button>

              {[
                {
                  slug: "all",
                  label: typeof totalCount === "number" ? `Tất cả (${totalCount})` : "Tất cả",
                },
                ...fields,
              ].map((f) => (
                <button
                  key={f.slug}
                  type="button"
                  onClick={() => {
                    setActiveField(f.slug);
                    setPage(1);
                  }}
                  className={`flex-shrink-0 min-h-[44px] px-3.5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                    activeField === f.slug
                      ? "bg-blue-600 text-white"
                      : "bg-white text-gray-700 border border-gray-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {eformsRes.loading || eformsRes.error ? (
              <RemoteState {...eformsRes} />
            ) : items.length === 0 ? (
              <Box className="mx-4 bg-white rounded-xl p-8 text-center">
                <Icon icon="zi-search" className="text-gray-300 mb-2" size={40} />
                <Text className="text-gray-500 text-base">
                  Không tìm thấy biểu mẫu phù hợp.
                </Text>
              </Box>
            ) : (
              <div className="mx-4 space-y-2.5">
                {items.map((item) => {
                  const pdfCount = getPdfFiles(item).length;
                  return (
                    <Box
                      key={item.stt}
                      className="bg-white rounded-2xl p-3.5 shadow-sm border border-gray-100 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 whitespace-nowrap">
                          #{item.stt} • Quầy {item.counterCode}
                        </span>
                        {item.supportsInteractive ? (
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 font-bold whitespace-nowrap">
                            Điền trực tuyến
                          </span>
                        ) : !item.hasForm ? (
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium whitespace-nowrap">
                            Không cần đơn
                          </span>
                        ) : (
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 font-semibold whitespace-nowrap">
                            {pdfCount} bản PDF
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate(`/eforms/${item.stt}`)}
                        className="w-full text-left active:opacity-75 space-y-1"
                      >
                        <Text className="text-gray-900 font-bold text-base leading-snug line-clamp-2">
                          {item.name}
                        </Text>
                        <Text className="text-gray-500 text-xs truncate">
                          Mã {item.code} • {item.fieldLabel}
                        </Text>
                      </button>

                      {item.supportsInteractive ? (
                        <button
                          type="button"
                          onClick={() => navigate(`/eforms/${item.stt}`)}
                          className="w-full min-h-[46px] px-3 py-2 bg-blue-600 text-white rounded-xl text-base font-bold leading-snug flex items-center justify-center gap-1.5 text-center active:opacity-85"
                        >
                          <Icon icon="zi-edit-text" size={17} className="flex-shrink-0" />
                          <span>Điền phiếu & Đặt lịch</span>
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/eforms/${item.stt}`)}
                            className="min-w-0 min-h-[44px] px-2.5 py-2 bg-blue-50 text-blue-700 rounded-xl text-sm font-semibold leading-tight flex items-center justify-center gap-1.5 text-center active:opacity-80"
                          >
                            <Icon icon="zi-file" size={16} className="flex-shrink-0" />
                            <span>Xem PDF mẫu</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                buildQueueBookingUrl({
                                  fieldSlug: item.fieldSlug,
                                  procedureId: item.id,
                                }),
                              )
                            }
                            className="min-w-0 min-h-[44px] px-2.5 py-2 bg-gray-100 text-gray-800 rounded-xl text-sm font-semibold leading-tight flex items-center justify-center gap-1.5 text-center active:opacity-80"
                          >
                            <Icon icon="zi-calendar" size={16} className="flex-shrink-0" />
                            <span>Đặt lịch</span>
                          </button>
                        </div>
                      )}
                    </Box>
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <Pagination
                page={page}
                totalPages={totalPages}
                onChange={setPage}
                disabled={eformsRes.loading}
              />
            )}

            {/* Liên kết Google Drive tổng hợp (chỉ hiển thị khi API cung cấp) */}
            {summary?.rootFolderUrl && (
              <Box className="mx-4 mt-4 bg-white rounded-2xl p-4 shadow-sm border border-blue-100 space-y-2.5">
                <Text className="text-gray-900 font-bold text-base">
                  Kho lưu trữ biểu mẫu trên Google Drive
                </Text>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => runZaloAction(() => openServicePortal(summary.rootFolderUrl))}
                    className="w-full min-h-[46px] px-3.5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold flex items-center justify-between gap-2 text-left"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon icon="zi-share-external-1" size={16} className="flex-shrink-0" />
                      <span className="leading-snug">Mở thư mục Google Drive</span>
                    </span>
                    <Icon icon="zi-chevron-right" size={16} className="flex-shrink-0" />
                  </button>
                  {summary.excelUrl && (
                    <button
                      type="button"
                      onClick={() => runZaloAction(() => openServicePortal(summary.excelUrl))}
                      className="w-full min-h-[44px] px-3.5 py-2 bg-green-50 border border-green-200 text-green-800 rounded-xl text-sm font-bold leading-snug flex items-center justify-center gap-1.5 text-center"
                    >
                      <Icon icon="zi-download" size={16} className="flex-shrink-0" />
                      <span>Bảng Excel tổng hợp link</span>
                    </button>
                  )}
                </div>
              </Box>
            )}
          </>
        ) : (
          /* Tab 2: Phiếu eForm của tôi */
          <div className="mx-4 space-y-2.5">
            {mineRes.loading || mineRes.error ? (
              <RemoteState {...mineRes} />
            ) : submissions.length === 0 ? (
              <Box className="bg-white rounded-2xl p-6 text-center space-y-3">
                <Icon icon="zi-note" className="text-gray-300 mx-auto" size={40} />
                <Text className="text-gray-600 text-base">
                  Bạn chưa có phiếu eForm nào được điền trên thiết bị này.
                </Text>
                <button
                  type="button"
                  onClick={() => {
                    setInteractiveOnly(true);
                    setPage(1);
                    setTab("catalog");
                  }}
                  className="min-h-[46px] px-4 py-2.5 bg-blue-600 text-white rounded-xl text-base font-semibold"
                >
                  Chọn mẫu để điền
                </button>
              </Box>
            ) : (
              submissions.map((sub) => (
                <Box
                  key={sub.id}
                  className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                      {sub.submissionCode}
                    </span>
                    {sub.appointment ? (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-green-100 text-green-800 font-semibold whitespace-nowrap">
                        Số {sub.appointment.displayNumber}
                      </span>
                    ) : (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold whitespace-nowrap">
                        Chưa đặt lịch
                      </span>
                    )}
                  </div>

                  <div>
                    <Text className="text-gray-900 font-bold text-base leading-snug">
                      {sub.formTitle}
                    </Text>
                    <Text className="text-gray-500 text-xs mt-1 truncate">
                      {sub.procedureName} (Quầy {sub.counterCode})
                    </Text>
                  </div>

                  {sub.appointment && (
                    <div className="p-2.5 bg-green-50 border border-green-100 rounded-xl text-sm text-green-900">
                      Lịch hẹn <strong>{sub.appointment.lookupCode}</strong> •{" "}
                      {sub.appointment.serviceDate} ({sub.appointment.slotRange})
                    </div>
                  )}

                  {sub.status === "DRAFT_READY" ? (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setPreviewSubmission(sub)}
                        className="min-w-0 min-h-[44px] px-2.5 py-2 bg-blue-50 text-blue-700 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 text-center"
                      >
                        <Icon icon="zi-file" size={16} className="flex-shrink-0" />
                        <span>Xem PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBookWithSubmission(sub)}
                        className="min-w-0 min-h-[44px] px-2.5 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 text-center"
                      >
                        <Icon icon="zi-calendar" size={16} className="flex-shrink-0" />
                        <span>Đặt lịch</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPreviewSubmission(sub)}
                      className="w-full min-h-[44px] px-3 py-2 bg-blue-50 text-blue-700 rounded-xl text-sm font-semibold leading-snug flex items-center justify-center gap-1.5 text-center"
                    >
                      <Icon icon="zi-file" size={16} className="flex-shrink-0" />
                      <span>Xem bản PDF đã điền</span>
                    </button>
                  )}
                </Box>
              ))
            )}
          </div>
        )}
      </div>

      <EformPreviewModal
        submission={previewSubmission}
        onClose={() => setPreviewSubmission(null)}
        onBookWithEform={handleBookWithSubmission}
      />
    </Page>
  );
}

export default function EformsPage() {
  if (!isEformEnabled()) {
    return <EformUnderDevelopment title="Kho phiếu eForm (PDF)" />;
  }
  return <EformsCatalogContent />;
}
