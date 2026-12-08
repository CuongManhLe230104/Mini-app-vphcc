/**
 * [DỮ LIỆU MẪU] Danh sách 41 thủ tục hành chính đồng bộ với kho eForm kiểm thử.
 * CHƯA ĐỒNG BỘ nguồn chính thức — mọi trường thời hạn, lệ phí, thành phần hồ sơ bên dưới
 * đều là dữ liệu mẫu minh họa, KHÔNG thay thế thông tin pháp lý chính thức.
 */
import { EFORMS_LIST, EFORM_FIELDS } from "./eforms.js";

export const PROCEDURE_FIELDS = EFORM_FIELDS.map((f) => ({
  id: f.id,
  slug: f.slug,
  label: f.label,
  counterCode: f.counterCode,
  sortOrder: f.sortOrder,
}));

function buildMockProcedureMeta(item) {
  if (item.fieldSlug === "certification") {
    return {
      deadline: "[DỮ LIỆU MẪU] Đang cập nhật theo quy trình chính thức (tham khảo: trong ngày làm việc)",
      fee: "[DỮ LIỆU MẪU] Đang cập nhật theo mức thu lệ phí hiện hành",
      components: [
        "[DỮ LIỆU MẪU] Bản chính giấy tờ, văn bản cần chứng thực / giấy tờ đề nghị chứng thực chữ ký",
        "[DỮ LIỆU MẪU] CCCD/Hộ chiếu còn giá trị sử dụng của người yêu cầu chứng thực",
        "[DỮ LIỆU MẪU] Không yêu cầu tờ khai riêng (vui lòng đối chiếu hướng dẫn chính thức tại Trung tâm)",
      ],
    };
  }
  if (item.fieldSlug === "civil") {
    return {
      deadline: "[DỮ LIỆU MẪU] Đang cập nhật theo từng thủ tục hộ tịch cụ thể",
      fee: "[DỮ LIỆU MẪU] Đang cập nhật theo Nghị quyết HĐND hiện hành",
      components: [
        `[DỮ LIỆU MẪU] Tờ khai hộ tịch tham khảo (${item.legalBasis})`,
        "[DỮ LIỆU MẪU] CCCD/Hộ chiếu/Giấy tờ chứng minh cư trú của người yêu cầu (đối chiếu)",
        "[DỮ LIỆU MẪU] Giấy tờ chứng minh sự kiện hộ tịch liên quan (đối chiếu quy định chính thức)",
      ],
    };
  }
  if (item.fieldSlug === "business-household") {
    return {
      deadline: "[DỮ LIỆU MẪU] Đang cập nhật theo quy trình đăng ký hộ kinh doanh chính thức",
      fee: "[DỮ LIỆU MẪU] Đang cập nhật theo quy định lệ phí hiện hành",
      components: [
        `[DỮ LIỆU MẪU] Biểu mẫu đề nghị đăng ký hộ kinh doanh tham khảo (${item.legalBasis})`,
        "[DỮ LIỆU MẪU] Bản sao CCCD của chủ hộ / các thành viên hộ gia đình (nếu góp vốn)",
        "[DỮ LIỆU MẪU] Giấy tờ chứng minh quyền sử dụng địa điểm kinh doanh (nếu có yêu cầu)",
      ],
    };
  }
  if (item.fieldSlug === "construction-planning") {
    return {
      deadline: "[DỮ LIỆU MẪU] Đang cập nhật theo quy trình cấp phép xây dựng chính thức",
      fee: "[DỮ LIỆU MẪU] Đang cập nhật theo quy định lệ phí cấp phép xây dựng hiện hành",
      components: [
        `[DỮ LIỆU MẪU] Đơn đề nghị tham khảo (${item.legalBasis})`,
        "[DỮ LIỆU MẪU] Giấy tờ chứng minh quyền sử dụng đất hợp pháp",
        "[DỮ LIỆU MẪU] Bộ bản vẽ thiết kế xây dựng / hồ sơ hiện trạng theo quy định",
      ],
    };
  }
  if (item.fieldSlug === "land") {
    return {
      deadline: "[DỮ LIỆU MẪU] Đang cập nhật theo quy trình giải quyết thủ tục đất đai",
      fee: "[DỮ LIỆU MẪU] Đang cập nhật theo quy định lệ phí/nghĩa vụ tài chính hiện hành",
      components: [
        `[DỮ LIỆU MẪU] Đơn/Biên bản đề nghị tham khảo (${item.legalBasis})`,
        "[DỮ LIỆU MẪU] Giấy chứng nhận QSDĐ hoặc giấy tờ liên quan nguồn gốc sử dụng đất",
        "[DỮ LIỆU MẪU] CCCD/Giấy tờ nhân thân và sơ đồ thửa đất liên quan",
      ],
    };
  }
  return {
    deadline: "[DỮ LIỆU MẪU] Đang cập nhật theo quy trình thẩm định chính thức",
    fee: "[DỮ LIỆU MẪU] Đang cập nhật (vui lòng xác nhận với Trung tâm)",
    components: [
      `[DỮ LIỆU MẪU] Đơn/Tờ khai đề nghị tham khảo (${item.legalBasis})`,
      "[DỮ LIỆU MẪU] CCCD/Định danh cá nhân của người đề nghị hoặc người khai hộ",
      "[DỮ LIỆU MẪU] Giấy tờ chứng minh đối tượng, điều kiện hưởng chính sách liên quan",
    ],
  };
}

export const PROCEDURES = EFORMS_LIST.map((item) => {
  const meta = buildMockProcedureMeta(item);
  return {
    id: item.id,
    stt: item.stt,
    code: item.code,
    name: item.name,
    fieldId: item.fieldSlug,
    field: {
      id: item.fieldSlug,
      slug: item.fieldSlug,
      label: item.fieldLabel,
    },
    counterCode: item.counterCode,
    authority: "UBND xã Nghĩa Thành, TP. Hồ Chí Minh [DỮ LIỆU MẪU]",
    deadline: meta.deadline,
    fee: meta.fee,
    components: meta.components,
    submission: item.submission
      ? `[DỮ LIỆU MẪU] ${item.submission}`
      : `[DỮ LIỆU MẪU] Nộp trực tiếp tại Quầy ${item.counterCode} — Trung tâm PVHCC xã Nghĩa Thành hoặc nộp trực tuyến qua Cổng Dịch vụ công Quốc gia.`,
    sourceUrl: item.sourceUrl || "https://dichvucong.gov.vn",
    reviewDate: null,
    isValid: true,
    legalBasis: item.legalBasis,
    eform: {
      stt: item.stt,
      hasForm: item.hasForm,
      fileCount: item.files.length,
      pdfCount: item.pdfCount,
      supportsInteractive: item.supportsInteractive,
      folderUrl: item.folderUrl,
      files: item.files,
    },
    noticeLinks: [],
  };
});
