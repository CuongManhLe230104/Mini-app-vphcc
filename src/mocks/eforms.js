/**
 * [DỮ LIỆU MẪU] Danh mục 41 biểu mẫu eForm & dữ liệu điền thử cho 6 biểu mẫu trực tuyến
 * Bao phủ đầy đủ 4 quầy tiếp nhận (Q1–Q4) tại Trung tâm PVHCC xã Nghĩa Thành.
 * Lưu ý: Cấu trúc trường (schema) và kiểm tra hợp lệ nằm tại src/features/eforms/.
 */
import { EFORMS_41, EFORM_FIELDS, EFORM_DRIVE_SUMMARY } from "./eforms-catalog.data.js";
import {
  INTERACTIVE_EFORM_SCHEMAS as BASE_EFORM_SCHEMAS,
  getInteractiveSchema as getBaseInteractiveSchema,
} from "../features/eforms/schemas.js";
import { validateEformValues } from "../features/eforms/validation.js";
import { getPdfFiles, getPrimaryPdf } from "../features/eforms/helpers.js";

export { EFORMS_41, EFORM_FIELDS, EFORM_DRIVE_SUMMARY, getPdfFiles, getPrimaryPdf, validateEformValues };

/** [DỮ LIỆU MẪU] Giá trị điền thử chỉ dùng trong chế độ kiểm thử (mock mode) */
export const MOCK_EFORM_SAMPLES = {
  "01": {
    requesterName: "Nguyễn Văn A [Mẫu]",
    requesterId: "077092000000",
    requesterPhone: "0912345678",
    requesterAddress: "Tổ 6, ấp Sông Cầu, xã Nghĩa Thành, Thành phố Hồ Chí Minh",
    relationToChild: "Cha đẻ",
    childName: "Nguyễn Minh K",
    childGender: "Nam",
    childDob: "25/11/2026",
    birthPlace: "Bệnh viện Bà Rịa, phường Bà Rịa, TP. Hồ Chí Minh",
    motherName: "Trần Thị B",
    fatherName: "Nguyễn Văn A",
  },
  "02": {
    maleName: "Lê Hoàng N [Mẫu]",
    maleDob: "14/05/1996",
    maleId: "077096000000",
    maleAddress: "Ấp Vinh Thanh, xã Nghĩa Thành, Thành phố Hồ Chí Minh",
    femaleName: "Phạm Ngọc M",
    femaleDob: "20/09/1998",
    femaleId: "077198000000",
    femaleAddress: "Ấp Sông Cầu, xã Nghĩa Thành, Thành phố Hồ Chí Minh",
    marriageTimes: "Nam: lần 1 / Nữ: lần 1",
    contactPhone: "0987654321",
  },
  "12": {
    requesterName: "Trần Minh T [Mẫu]",
    dob: "10/08/1995",
    idNumber: "077095000000",
    requesterPhone: "0909112233",
    residenceHistory: "Từ tháng 08/2015 đến nay: thường trú tại Tổ 4, ấp Phú Sơn, xã Nghĩa Thành, TP. Hồ Chí Minh.",
    maritalStatus: "Chưa kết hôn lần nào",
    purpose: "Làm thủ tục đăng ký kết hôn tại UBND xã Long Sơn",
  },
  "38": {
    ownerName: "Võ Thị H [Mẫu]",
    ownerDob: "12/03/1988",
    ownerId: "077188000000",
    ownerPhone: "0933445566",
    businessName: "Hộ kinh doanh Tạp hóa Bình Minh",
    businessAddress: "Tổ 2, ấp Sông Cầu, xã Nghĩa Thành, Thành phố Hồ Chí Minh",
    businessLines: "Bán lẻ lương thực, thực phẩm, đồ uống và hàng tiêu dùng thiết yếu (4711)",
    capital: "150.000.000 đồng",
    employeesCount: "2",
  },
  "34": {
    investorName: "Đỗ Quốc B [Mẫu]",
    investorId: "077085000000",
    investorPhone: "0918223344",
    investorAddress: "Tổ 5, ấp Nghĩa Hạ, xã Nghĩa Thành, Thành phố Hồ Chí Minh",
    siteLocation: "Thửa đất số 214, tờ bản đồ số 16, ấp Nghĩa Hạ, xã Nghĩa Thành, TP. Hồ Chí Minh",
    projectType: "Nhà ở riêng lẻ (cấp III/IV)",
    buildArea: "Tầng 1: 85 m² / Tổng diện tích sàn: 150 m²",
    floorsAndHeight: "02 tầng, chiều cao tối đa 8,2 m",
    requestedDuration: "Đến khi Nhà nước triển khai thực hiện quy hoạch theo quy định",
  },
  "23": {
    applicantName: "Nguyễn Thị T [Mẫu]",
    applicantDob: "02/04/1950",
    applicantId: "077150000000",
    residence: "Tổ 3, ấp Bình Mỹ, xã Nghĩa Thành, Thành phố Hồ Chí Minh",
    eligibilityGroup: "Từ đủ 75 tuổi trở lên, không hưởng lương hưu/BHXH hằng tháng",
    paymentMethod: "Qua tài khoản ngân hàng",
    bankInfo: "Agribank — STK 5600000000000 (Chủ TK: Nguyễn Thị T)",
    declarantInfo: "Nguyễn Văn H (con trai khai hộ)",
    contactPhone: "0977889900",
  },
};

/** Schema kèm dữ liệu mẫu (chỉ dùng trong thư mục src/mocks/ và kiểm thử). */
export const INTERACTIVE_EFORM_SCHEMAS = Object.fromEntries(
  Object.entries(BASE_EFORM_SCHEMAS).map(([stt, schema]) => [
    stt,
    { ...schema, sampleValues: MOCK_EFORM_SAMPLES[stt] || null },
  ]),
);

export function getInteractiveSchema(stt) {
  const base = getBaseInteractiveSchema(stt);
  if (!base) return null;
  return { ...base, sampleValues: MOCK_EFORM_SAMPLES[base.stt] || null };
}

export const EFORMS_LIST = EFORMS_41.map((item) => {
  const schema = getInteractiveSchema(item.stt);
  const pdfFiles = getPdfFiles(item);
  return {
    ...item,
    pdfFiles,
    pdfCount: pdfFiles.length,
    supportsInteractive: Boolean(schema),
    shortName: schema?.shortName || null,
    sampleValues: schema?.sampleValues || null,
    interactiveSchema: schema,
  };
});

export function getEformByStt(stt) {
  const normalized = String(stt || "").trim().padStart(2, "0");
  return EFORMS_LIST.find((e) => e.stt === normalized || e.id === String(stt || "").trim()) || null;
}

export function getEformByProcedureId(procedureId) {
  if (!procedureId) return null;
  const raw = String(procedureId).trim();
  return EFORMS_LIST.find((e) => e.id === raw || e.stt === raw || e.code === raw) || null;
}

export function getEformByCode(code) {
  if (!code) return null;
  return EFORMS_LIST.find((e) => e.code === String(code).trim()) || null;
}
