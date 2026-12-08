/**
 * Định nghĩa cấu trúc trường dữ liệu cho 6 biểu mẫu eForm hỗ trợ điền trực tuyến
 * phủ 4 quầy tiếp nhận (Q1–Q4) tại Trung tâm PVHCC xã Nghĩa Thành.
 * Không chứa dữ liệu mẫu (mock sampleValues nằm riêng tại src/mocks/eforms.js).
 */
export const INTERACTIVE_EFORM_SCHEMAS = {
  "01": {
    stt: "01",
    shortName: "Đăng ký khai sinh",
    formCode: "TK-KS-TT04",
    formTitle: "TỜ KHAI ĐĂNG KÝ KHAI SINH",
    legalBasis: "Phụ lục 5 Thông tư 04/2024/TT-BTP",
    shortDescription:
      "Khai trước thông tin người yêu cầu, thông tin trẻ và cha/mẹ để cán bộ Quầy 1 đối chiếu nhanh khi đến nộp hồ sơ.",
    contactNameKey: "requesterName",
    contactPhoneKey: "requesterPhone",
    fields: [
      { key: "requesterName", label: "Họ, chữ đệm, tên người yêu cầu", type: "text", required: true, placeholder: "VD: Nguyễn Văn A" },
      { key: "requesterId", label: "Số CCCD/Định danh cá nhân người yêu cầu", type: "text", format: "citizen-id", inputMode: "numeric", maxLength: 12, required: true, placeholder: "VD: 077092000000 (12 chữ số)" },
      { key: "requesterPhone", label: "Số điện thoại liên hệ", type: "tel", required: true, placeholder: "VD: 0912345678" },
      { key: "requesterAddress", label: "Nơi cư trú hiện tại", type: "text", required: true, placeholder: "Tổ, ấp, xã Nghĩa Thành, TP. Hồ Chí Minh" },
      { key: "relationToChild", label: "Quan hệ với người được khai sinh", type: "select", required: true, options: ["Cha đẻ", "Mẹ đẻ", "Ông/Bà", "Người thân khác"] },
      { key: "childName", label: "Họ, chữ đệm, tên dự kiến đặt cho trẻ", type: "text", required: true, placeholder: "VD: Nguyễn Minh K" },
      { key: "childGender", label: "Giới tính của trẻ", type: "select", required: true, options: ["Nam", "Nữ"] },
      { key: "childDob", label: "Ngày, tháng, năm sinh", type: "text", format: "birth-date", inputMode: "numeric", maxLength: 10, required: true, placeholder: "DD/MM/YYYY" },
      { key: "birthPlace", label: "Nơi sinh (cơ sở y tế / địa danh)", type: "text", required: true, placeholder: "VD: Bệnh viện Bà Rịa, phường Bà Rịa, TP. HCM" },
      { key: "motherName", label: "Họ, tên người mẹ", type: "text", required: true, placeholder: "VD: Trần Thị B" },
      { key: "fatherName", label: "Họ, tên người cha", type: "text", required: false, placeholder: "VD: Nguyễn Văn A (để trống nếu chưa xác định)" },
    ],
  },
  "02": {
    stt: "02",
    shortName: "Đăng ký kết hôn",
    formCode: "TK-KH-TT04",
    formTitle: "TỜ KHAI ĐĂNG KÝ KẾT HÔN",
    legalBasis: "Phụ lục 5 Thông tư 04/2024/TT-BTP",
    shortDescription:
      "Chuẩn bị trước thông tin hai bên nam, nữ để Quầy 1 kiểm tra và in trích lục nhanh khi hai bên đến ký sổ.",
    contactNameKey: "maleName",
    contactPhoneKey: "contactPhone",
    fields: [
      { key: "maleName", label: "Họ, chữ đệm, tên bên nam", type: "text", required: true, placeholder: "VD: Lê Hoàng N" },
      { key: "maleDob", label: "Ngày sinh bên nam", type: "text", format: "birth-date", inputMode: "numeric", maxLength: 10, required: true, placeholder: "DD/MM/YYYY" },
      { key: "maleId", label: "Số CCCD bên nam", type: "text", format: "citizen-id", inputMode: "numeric", maxLength: 12, required: true, placeholder: "VD: 077096000000 (12 chữ số)" },
      { key: "maleAddress", label: "Nơi cư trú bên nam", type: "text", required: true, placeholder: "Địa chỉ thường trú/tạm trú" },
      { key: "femaleName", label: "Họ, chữ đệm, tên bên nữ", type: "text", required: true, placeholder: "VD: Phạm Ngọc M" },
      { key: "femaleDob", label: "Ngày sinh bên nữ", type: "text", format: "birth-date", inputMode: "numeric", maxLength: 10, required: true, placeholder: "DD/MM/YYYY" },
      { key: "femaleId", label: "Số CCCD bên nữ", type: "text", format: "citizen-id", inputMode: "numeric", maxLength: 12, required: true, placeholder: "VD: 077198000000 (12 chữ số)" },
      { key: "femaleAddress", label: "Nơi cư trú bên nữ", type: "text", required: true, placeholder: "Địa chỉ thường trú/tạm trú" },
      { key: "marriageTimes", label: "Lần kết hôn (Nam / Nữ)", type: "text", required: true, placeholder: "VD: Lần thứ nhất / Lần thứ nhất" },
      { key: "contactPhone", label: "Số điện thoại liên hệ chung", type: "tel", required: true, placeholder: "VD: 0987654321" },
    ],
  },
  "12": {
    stt: "12",
    shortName: "Xác nhận hôn nhân",
    formCode: "TK-XNTTHN-TT04",
    formTitle: "TỜ KHAI CẤP GIẤY XÁC NHẬN TÌNH TRẠNG HÔN NHÂN",
    legalBasis: "Phụ lục 5 Thông tư 04/2024/TT-BTP",
    shortDescription:
      "Khai thông tin nhân thân, thời gian cư trú và mục đích sử dụng giấy xác nhận tình trạng hôn nhân.",
    contactNameKey: "requesterName",
    contactPhoneKey: "requesterPhone",
    fields: [
      { key: "requesterName", label: "Họ, chữ đệm, tên người yêu cầu", type: "text", required: true, placeholder: "VD: Trần Minh T" },
      { key: "dob", label: "Ngày, tháng, năm sinh", type: "text", format: "birth-date", inputMode: "numeric", maxLength: 10, required: true, placeholder: "DD/MM/YYYY" },
      { key: "idNumber", label: "Số CCCD/Định danh cá nhân", type: "text", format: "citizen-id", inputMode: "numeric", maxLength: 12, required: true, placeholder: "VD: 077095000000 (12 chữ số)" },
      { key: "requesterPhone", label: "Số điện thoại liên hệ", type: "tel", required: true, placeholder: "VD: 0909112233" },
      { key: "residenceHistory", label: "Nơi cư trú từ đủ tuổi kết hôn đến nay", type: "textarea", required: true, placeholder: "Ghi rõ thời gian và địa chỉ cư trú tại xã Nghĩa Thành" },
      { key: "maritalStatus", label: "Tình trạng hôn nhân hiện tại", type: "select", required: true, options: ["Chưa kết hôn lần nào", "Đã ly hôn (có bản án/quyết định)", "Vợ/Chồng đã chết"] },
      { key: "purpose", label: "Mục đích sử dụng giấy xác nhận", type: "text", required: true, placeholder: "VD: Làm thủ tục đăng ký kết hôn / Vay vốn ngân hàng" },
    ],
  },
  "38": {
    stt: "38",
    shortName: "Thành lập hộ kinh doanh",
    formCode: "M1-HKD-TT68",
    formTitle: "GIẤY ĐỀ NGHỊ ĐĂNG KÝ HỘ KINH DOANH",
    legalBasis: "Mẫu số 1 Phụ lục II Thông tư 68/2025/TT-BTC",
    shortDescription:
      "Điền trước tên hộ kinh doanh, địa điểm, ngành nghề và vốn kinh doanh để Quầy 2 tiếp nhận cấp Giấy chứng nhận nhanh.",
    contactNameKey: "ownerName",
    contactPhoneKey: "ownerPhone",
    fields: [
      { key: "ownerName", label: "Họ và tên chủ hộ kinh doanh", type: "text", required: true, placeholder: "VD: Võ Thị H" },
      { key: "ownerDob", label: "Ngày sinh chủ hộ", type: "text", format: "birth-date", inputMode: "numeric", maxLength: 10, required: true, placeholder: "DD/MM/YYYY" },
      { key: "ownerId", label: "Số CCCD chủ hộ kinh doanh", type: "text", format: "citizen-id", inputMode: "numeric", maxLength: 12, required: true, placeholder: "VD: 077188000000 (12 chữ số)" },
      { key: "ownerPhone", label: "Số điện thoại liên hệ", type: "tel", required: true, placeholder: "VD: 0933445566" },
      { key: "businessName", label: "Tên hộ kinh doanh dự kiến", type: "text", required: true, placeholder: "VD: Hộ kinh doanh Tạp hóa H Quê" },
      { key: "businessAddress", label: "Địa điểm kinh doanh", type: "text", required: true, placeholder: "Số nhà/tổ/ấp, xã Nghĩa Thành, TP. Hồ Chí Minh" },
      { key: "businessLines", label: "Ngành, nghề kinh doanh chính", type: "textarea", required: true, placeholder: "Mô tả ngành nghề bán lẻ, ăn uống, dịch vụ..." },
      { key: "capital", label: "Vốn kinh doanh (VNĐ)", type: "text", required: true, placeholder: "VD: 100.000.000 đồng" },
      { key: "employeesCount", label: "Số lao động dự kiến (người)", type: "text", format: "nonnegative-integer", inputMode: "numeric", maxLength: 6, required: true, placeholder: "VD: 2" },
    ],
  },
  "34": {
    stt: "34",
    shortName: "GPXD có thời hạn",
    formCode: "M01-GPXD-ND217",
    formTitle: "ĐƠN ĐỀ NGHỊ CẤP GIẤY PHÉP XÂY DỰNG CÓ THỜI HẠN",
    legalBasis: "Mẫu số 01 Phụ lục II Nghị định 217/2026/NĐ-CP",
    shortDescription:
      "Khai thông tin chủ đầu tư, thửa đất và quy mô công trình để Quầy 3 rà soát hồ sơ cấp phép xây dựng.",
    contactNameKey: "investorName",
    contactPhoneKey: "investorPhone",
    fields: [
      { key: "investorName", label: "Tên chủ đầu tư / Người đề nghị", type: "text", required: true, placeholder: "VD: Đỗ Quốc B" },
      { key: "investorId", label: "Số CCCD/Định danh cá nhân", type: "text", format: "citizen-id", inputMode: "numeric", maxLength: 12, required: true, placeholder: "VD: 077085000000 (12 chữ số)" },
      { key: "investorPhone", label: "Số điện thoại liên hệ", type: "tel", required: true, placeholder: "VD: 0918223344" },
      { key: "investorAddress", label: "Địa chỉ liên hệ của chủ đầu tư", type: "text", required: true, placeholder: "Địa chỉ thường trú" },
      { key: "siteLocation", label: "Vị trí xây dựng (Số thửa, Tờ bản đồ, Ấp)", type: "text", required: true, placeholder: "VD: Thửa 125, Tờ bản đồ 18, ấp Nghĩa Hạ, xã Nghĩa Thành" },
      { key: "projectType", label: "Loại công trình / Nhà ở", type: "select", required: true, options: ["Nhà ở riêng lẻ (cấp III/IV)", "Công trình cấp III, cấp IV khác"] },
      { key: "buildArea", label: "Diện tích xây dựng tầng 1 & Tổng diện tích sàn (m²)", type: "text", format: "build-area", required: true, placeholder: "VD: 90 m² / Tổng sàn 160 m²" },
      { key: "floorsAndHeight", label: "Số tầng & Chiều cao công trình", type: "text", required: true, placeholder: "VD: 2 tầng, cao 8,5 m" },
      { key: "requestedDuration", label: "Thời hạn đề nghị tồn tại công trình", type: "text", required: true, placeholder: "VD: 05 năm hoặc đến khi Nhà nước thực hiện quy hoạch" },
    ],
  },
  "23": {
    stt: "23",
    shortName: "Trợ cấp hưu trí xã hội",
    formCode: "M01-HTXH-ND335",
    formTitle: "TỜ KHAI ĐỀ NGHỊ TRỢ CẤP HƯU TRÍ XÃ HỘI",
    legalBasis: "Mẫu số 01 Nghị định 335/2026/NĐ-CP",
    shortDescription:
      "Khai thông tin người cao tuổi đủ điều kiện hưởng trợ cấp hưu trí xã hội và hình thức nhận hỗ trợ tại Quầy 4.",
    contactNameKey: "applicantName",
    contactPhoneKey: "contactPhone",
    fields: [
      { key: "applicantName", label: "Họ và tên người đề nghị hưởng", type: "text", required: true, placeholder: "VD: Nguyễn Thị T" },
      { key: "applicantDob", label: "Ngày, tháng, năm sinh", type: "text", format: "birth-date", inputMode: "numeric", maxLength: 10, required: true, placeholder: "DD/MM/YYYY" },
      { key: "applicantId", label: "Số CCCD/Định danh cá nhân", type: "text", format: "citizen-id", inputMode: "numeric", maxLength: 12, required: true, placeholder: "VD: 077150000000 (12 chữ số)" },
      { key: "residence", label: "Nơi đăng ký cư trú", type: "text", required: true, placeholder: "Tổ, ấp, xã Nghĩa Thành, TP. Hồ Chí Minh" },
      { key: "eligibilityGroup", label: "Đối tượng đề nghị hưởng", type: "select", required: true, options: ["Từ đủ 75 tuổi trở lên, không hưởng lương hưu/BHXH hằng tháng", "Từ đủ 70 đến dưới 75 tuổi thuộc hộ nghèo/cận nghèo"] },
      { key: "paymentMethod", label: "Hình thức nhận trợ cấp", type: "select", required: true, options: ["Qua tài khoản ngân hàng", "Nhận trực tiếp bằng tiền mặt"] },
      { key: "bankInfo", label: "Số tài khoản & Ngân hàng (nếu chuyển khoản)", type: "text", required: false, requiredWhen: { field: "paymentMethod", equals: "Qua tài khoản ngân hàng" }, placeholder: "VD: Agribank — STK 560..." },
      { key: "declarantInfo", label: "Người khai thay & Số điện thoại liên hệ", type: "text", required: true, placeholder: "Ghi rõ 'Bản thân' hoặc họ tên thân nhân" },
      { key: "contactPhone", label: "Số điện thoại liên hệ", type: "tel", required: true, placeholder: "VD: 0977889900" },
    ],
  },
};

export const INTERACTIVE_EFORM_STTS = Object.keys(INTERACTIVE_EFORM_SCHEMAS);

export function normalizeEformStt(stt) {
  const raw = String(stt ?? "").trim();
  if (!raw) return "";
  return /^\d+$/.test(raw) ? raw.padStart(2, "0") : raw;
}

export function getInteractiveSchema(stt) {
  const normalized = normalizeEformStt(stt);
  return INTERACTIVE_EFORM_SCHEMAS[normalized] || null;
}

export function isInteractiveStt(stt) {
  return Boolean(getInteractiveSchema(stt));
}
