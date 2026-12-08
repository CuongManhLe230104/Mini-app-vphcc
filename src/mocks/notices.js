/**
 * [DỮ LIỆU MẪU] Danh sách niêm yết công khai phục vụ test Mini App
 * Khớp cấu trúc API /notices và /notices/:id (bao gồm procedureLinks và relatedNotices).
 */
import { EFORM_DRIVE_SUMMARY } from "./eforms.js";

export const MOCK_NOTICES = [
  {
    id: "notice-mock-01",
    title: "[DỮ LIỆU MẪU] Niêm yết bộ 41 TTHC thường xuyên kèm biểu mẫu eForm theo Thông tư 02/2017/TT-VPCP",
    summary:
      "Điều 1. Công khai danh mục 41 thủ tục hành chính tiếp nhận thường xuyên tại Trung tâm Phục vụ hành chính công xã Nghĩa Thành kèm mẫu trống và mẫu ví dụ điền sẵn (Word/PDF), đã đối chiếu văn bản quy phạm pháp luật mới nhất 2024–2026.",
    description:
      "[DỮ LIỆU MẪU] Bộ hồ sơ niêm yết gồm 39 thủ tục có mẫu đơn chuẩn và 02 thủ tục Chứng thực không yêu cầu tờ khai riêng (tổng cộng 184 tệp Word/PDF lưu trữ công khai trên Google Drive).",
    noticeType: "PROCEDURE_ANNOUNCEMENT",
    legalStatus: "VALID",
    legalDocumentNumber: "TB-41-TTHC-TT02",
    legalDocumentDate: "2026-12-06",
    citedDateText: "06 tháng 12 năm 2026",
    publishingUnit: "Trung tâm Phục vụ hành chính công xã Nghĩa Thành",
    issuingAuthority: "UBND xã Nghĩa Thành",
    managingAuthority: "Văn phòng UBND & TTPVHCC",
    fieldTags: ["Hộ tịch", "Chứng thực", "Hộ kinh doanh", "Xây dựng", "Đất đai", "Bảo trợ xã hội"],
    startDate: "2026-12-06",
    endDate: "2030-12-31",
    isActive: true,
    sourcePortalUrl: "https://dichvucong.gov.vn",
    documents: [
      {
        id: "doc-01",
        name: "Bảng tổng hợp 41 TTHC & Link Google Drive eForm (Excel).xlsx",
        fileUrl: EFORM_DRIVE_SUMMARY.excelUrl,
      },
      {
        id: "doc-02",
        name: "Thư mục Google Drive 41 TTHC eForm (Word & PDF)",
        fileUrl: EFORM_DRIVE_SUMMARY.rootFolderUrl,
      },
    ],
    procedureLinks: [
      {
        id: "lnk-01",
        impactType: "NEW",
        receivingAuthority: "Quầy 1 — TTPVHCC xã Nghĩa Thành",
        resolvingAuthority: "UBND xã Nghĩa Thành",
        procedureId: "proc-01",
      },
      {
        id: "lnk-02",
        impactType: "AMENDED",
        receivingAuthority: "Quầy 2 — TTPVHCC xã Nghĩa Thành",
        resolvingAuthority: "UBND xã Nghĩa Thành",
        procedureId: "proc-38",
      },
    ],
  },
  {
    id: "notice-mock-02",
    title: "[DỮ LIỆU MẪU] Niêm yết biểu mẫu mới lĩnh vực Người có công & Bảo trợ xã hội (NĐ 335/2026/NĐ-CP & TT 19/2026/TT-BYT)",
    summary:
      "Cập nhật Mẫu số 01 (Trợ cấp hưu trí xã hội) và Mẫu số 03 (Hỗ trợ mai táng phí) theo Nghị định 335/2026/NĐ-CP; cập nhật Mẫu số 01 Giấy xác nhận khuyết tật theo Điều 1.8.a Thông tư 19/2026/TT-BYT.",
    description:
      "[DỮ LIỆU MẪU] Người dân đến Quầy 4 có thể xem hoặc điền sẵn Tờ khai trợ cấp hưu trí xã hội (Mẫu số 01) ngay trên Mini App trước khi đặt lịch.",
    noticeType: "PROCEDURE_ANNOUNCEMENT",
    legalStatus: "VALID",
    legalDocumentNumber: "335/2026/NĐ-CP",
    legalDocumentDate: "2026-08-21",
    citedDateText: "21 tháng 08 năm 2026",
    publishingUnit: "Trung tâm Phục vụ hành chính công xã Nghĩa Thành",
    issuingAuthority: "Chính phủ",
    managingAuthority: "Sở Nội vụ & Sở Y tế",
    fieldTags: ["Người có công & Bảo trợ xã hội", "Y tế"],
    startDate: "2026-10-05",
    endDate: "2030-12-31",
    isActive: true,
    sourcePortalUrl: "https://dichvucong.gov.vn",
    documents: [
      {
        id: "doc-03",
        name: "Mẫu số 01 — Tờ khai đề nghị trợ cấp hưu trí xã hội (NĐ 335/2026)",
        fileUrl: EFORM_DRIVE_SUMMARY.rootFolderUrl,
      },
    ],
    procedureLinks: [
      {
        id: "lnk-03",
        impactType: "REPLACED",
        receivingAuthority: "Quầy 4 — TTPVHCC xã Nghĩa Thành",
        resolvingAuthority: "UBND xã Nghĩa Thành",
        procedureId: "proc-23",
      },
    ],
  },
  {
    id: "notice-mock-03",
    title: "[DỮ LIỆU MẪU] Công bố thủ tục & biểu mẫu Cấp giấy phép xây dựng theo Nghị định 217/2026/NĐ-CP",
    summary:
      "Áp dụng Phụ lục II Mẫu số 01 và Mẫu số 02 Nghị định 217/2026/NĐ-CP (hiệu lực từ 01/07/2026) và Phụ lục III Thông tư 24/2026/TT-BXD đối với hồ sơ cấp phép xây dựng và cung cấp thông tin quy hoạch.",
    description:
      "[DỮ LIỆU MẪU] Bỏ mô hình phân cấp quận/huyện cũ, thống nhất thẩm quyền tiếp nhận tại Trung tâm PVHCC xã Nghĩa Thành (Quầy 3).",
    noticeType: "PROCEDURE_ANNOUNCEMENT",
    legalStatus: "VALID",
    legalDocumentNumber: "217/2026/NĐ-CP",
    legalDocumentDate: "2026-06-19",
    citedDateText: "19 tháng 06 năm 2026",
    publishingUnit: "Trung tâm Phục vụ hành chính công xã Nghĩa Thành",
    issuingAuthority: "Chính phủ & Bộ Xây dựng",
    managingAuthority: "Sở Xây dựng",
    fieldTags: ["Xây dựng & Quy hoạch"],
    startDate: "2026-07-01",
    endDate: "2030-12-31",
    isActive: true,
    sourcePortalUrl: "https://dichvucong.gov.vn",
    documents: [
      {
        id: "doc-04",
        name: "Bảng tổng hợp link biểu mẫu Word/PDF xây dựng (41 TTHC)",
        fileUrl: EFORM_DRIVE_SUMMARY.wordUrl,
      },
    ],
    procedureLinks: [
      {
        id: "lnk-04",
        impactType: "REPLACED",
        receivingAuthority: "Quầy 3 — TTPVHCC xã Nghĩa Thành",
        resolvingAuthority: "UBND xã Nghĩa Thành",
        procedureId: "proc-34",
      },
    ],
  },
  {
    id: "notice-mock-04",
    title: "[DỮ LIỆU MẪU] Quy trình nội bộ tiếp nhận hồ sơ trực tuyến & đặt lịch hẹn 4 quầy tại TTPVHCC xã Nghĩa Thành",
    summary:
      "Quy định khung giờ tiếp nhận 30 phút/lượt (07:30–11:30 và 13:30–17:00), cấp số thứ tự gọi ngay khi đặt lịch và khuyến khích người dân khai trước phiếu eForm trên Zalo Mini App.",
    description:
      "[DỮ LIỆU MẪU] Văn bản quy trình nội bộ phục vụ công khai quy trình tiếp nhận 4 quầy Q1–Q4.",
    noticeType: "INTERNAL_PROCESS",
    legalStatus: "VALID",
    legalDocumentNumber: "QT-01/TTPVHCC",
    legalDocumentDate: "2026-11-15",
    citedDateText: "15 tháng 11 năm 2026",
    publishingUnit: "Trung tâm Phục vụ hành chính công xã Nghĩa Thành",
    issuingAuthority: "UBND xã Nghĩa Thành",
    managingAuthority: "Sở Nội vụ",
    fieldTags: ["Hộ tịch", "Hộ kinh doanh", "Đất đai", "Xây dựng & Quy hoạch"],
    startDate: "2026-11-15",
    endDate: "2030-12-31",
    isActive: true,
    sourcePortalUrl: "https://dichvucong.gov.vn",
    documents: [],
    procedureLinks: [
      {
        id: "lnk-05",
        impactType: "INTERNAL_PROCESS",
        receivingAuthority: "Quầy 1 — TTPVHCC xã Nghĩa Thành",
        resolvingAuthority: "UBND xã Nghĩa Thành",
        procedureId: "proc-02",
      },
    ],
  },
  {
    id: "notice-mock-05",
    title: "[DỮ LIỆU MẪU] Thủ tục hành chính nội bộ phối hợp liên thông dữ liệu dân cư & đất đai",
    summary:
      "Văn bản phối hợp giải quyết thủ tục hành chính nội bộ giữa các cơ quan hành chính nhà nước, không tiếp nhận trực tiếp hồ sơ công dân.",
    description: "[DỮ LIỆU MẪU] Dữ liệu mẫu kiểm thử bộ lọc loại văn bản TTHC nội bộ.",
    noticeType: "INTERNAL_PROCEDURE",
    legalStatus: "PARTIALLY_EXPIRED",
    legalDocumentNumber: "NB-12/2025/UBND",
    legalDocumentDate: "2025-12-10",
    citedDateText: "10 tháng 12 năm 2025",
    publishingUnit: "Trung tâm Phục vụ hành chính công xã Nghĩa Thành",
    issuingAuthority: "Chủ tịch UBND TP. Hồ Chí Minh",
    managingAuthority: "Sở Nông nghiệp và Môi trường",
    fieldTags: ["Đất đai"],
    startDate: "2025-12-10",
    endDate: "2026-06-30",
    isActive: false,
    sourcePortalUrl: "https://dichvucong.gov.vn",
    documents: [],
    procedureLinks: [],
  },
];

export function getMockNoticesFilterMeta() {
  const fieldsSet = new Set();
  const authSet = new Set();
  for (const n of MOCK_NOTICES) {
    for (const tag of n.fieldTags || []) fieldsSet.add(tag);
    if (n.managingAuthority) authSet.add(n.managingAuthority);
  }
  return {
    fields: [...fieldsSet],
    managingAuthorities: [...authSet],
    years: ["2026", "2025"],
    noticeTypes: ["PROCEDURE_ANNOUNCEMENT", "INTERNAL_PROCESS", "INTERNAL_PROCEDURE"],
  };
}
