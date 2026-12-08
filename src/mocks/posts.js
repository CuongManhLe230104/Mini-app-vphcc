/**
 * [DỮ LIỆU MẪU] Danh sách tin tức, hướng dẫn, video phục vụ kiểm thử Mini App
 * Type sử dụng chữ IN HOA ('NEWS', 'GUIDE', 'VIDEO') khớp với phản hồi của backend API.
 */

export const POST_TYPES = [
  { id: "all", label: "Tất cả" },
  { id: "news", label: "Tin tức" },
  { id: "guide", label: "Hướng dẫn" },
  { id: "video", label: "Video" },
];

export const POSTS = [
  {
    id: "post-mock-1",
    type: "GUIDE",
    title: "[DỮ LIỆU MẪU] Ra mắt Kho 41 phiếu eForm chuẩn (Word/PDF) tích hợp đặt lịch đến Trung tâm",
    summary:
      "Người dân xã Nghĩa Thành có thể xem mẫu trống, mẫu ví dụ điền sẵn của 41 TTHC và điền nhanh 6 biểu mẫu trực tuyến để đính kèm khi đặt lịch hẹn.",
    content:
      "[DỮ LIỆU MẪU] Mục 'Phiếu eForm' trên Mini App tổng hợp đủ 41 thủ tục thường xuyên theo Thông tư 02/2017/TT-VPCP (184 file Word & PDF trên Google Drive). Đối với 6 thủ tục phổ biến ở cả 4 quầy (Khai sinh, Kết hôn, Xác nhận tình trạng hôn nhân, Đăng ký Hộ kinh doanh, GPXD có thời hạn, Trợ cấp hưu trí xã hội), người dân có thể điền sẵn thông tin trên điện thoại và đính kèm ngay vào phiếu đặt lịch.",
    publishedAt: "2026-12-06T08:30:00.000Z",
    isHighlighted: true,
    thumbnail: null,
    tags: ["eform", "dat-lich", "huong-dan"],
  },
  {
    id: "post-mock-2",
    type: "NEWS",
    title: "[DỮ LIỆU MẪU] Thông báo lịch tiếp công dân và giờ phục vụ 4 quầy TTPVHCC xã Nghĩa Thành",
    summary:
      "Trung tâm làm việc từ Thứ Hai đến Thứ Sáu (07:30–11:30 và 13:30–17:00), Thứ Bảy buổi sáng (07:30–11:30).",
    content:
      "[DỮ LIỆU MẪU] 4 quầy tiếp nhận chuyên trách gồm: Quầy 1 (Tư pháp – Hộ tịch & Chứng thực), Quầy 2 (Hộ kinh doanh – Môi trường), Quầy 3 (Đất đai – Quy hoạch – Xây dựng), Quầy 4 (Văn hóa – Giáo dục – Y tế – Bảo trợ xã hội). Khuyến khích người dân đặt lịch trước qua Mini App để nhận số gọi ngay.",
    publishedAt: "2026-12-04T09:00:00.000Z",
    isHighlighted: true,
    thumbnail: null,
    tags: ["thong-bao", "lich-lam-viec"],
  },
  {
    id: "post-mock-3",
    type: "NEWS",
    title: "[DỮ LIỆU MẪU] Cập nhật biểu mẫu mới theo NĐ 335/2026, NĐ 217/2026 và TT 19/2026/TT-BYT",
    summary:
      "Bộ biểu mẫu eForm của Trung tâm đã được rà soát, thay thế kịp thời các mẫu hết hiệu lực và bổ sung mẫu mới nhất.",
    content:
      "[DỮ LIỆU MẪU] Nội dung mẫu phục vụ kiểm thử giao diện Tin tức trên Mini App. Thông tin chính thức sẽ được cập nhật từ Trang quản trị Admin sau khi duyệt.",
    publishedAt: "2026-12-01T10:00:00.000Z",
    isHighlighted: true,
    thumbnail: null,
    tags: ["van-ban-moi", "eform"],
  },
  {
    id: "post-mock-4",
    type: "VIDEO",
    title: "[DỮ LIỆU MẪU] Video hướng dẫn xem mẫu eForm điền sẵn & đặt lịch 3 bước trên điện thoại",
    summary:
      "Hướng dẫn nhanh cách tra cứu biểu mẫu PDF điền sẵn, tự điền thông tin cá nhân và lấy số gọi trước tại quầy.",
    content:
      "[DỮ LIỆU MẪU] Video minh họa quy trình người dân chọn thủ tục -> xem mẫu ví dụ điền sẵn -> điền phiếu eForm -> chọn ngày/khung giờ -> nhận số thứ tự.",
    publishedAt: "2026-11-28T14:00:00.000Z",
    isHighlighted: false,
    thumbnail: null,
    videoUrl: null,
    tags: ["video", "mini-app"],
  },
  {
    id: "post-mock-5",
    type: "GUIDE",
    title: "[DỮ LIỆU MẪU] Lưu ý khi đi làm thủ tục Chứng thực bản sao & Chứng thực chữ ký (Quầy 1)",
    summary:
      "Hai thủ tục Chứng thực không yêu cầu người dân viết tờ khai riêng — chỉ cần mang bản chính và CCCD/Hộ chiếu.",
    content:
      "[DỮ LIỆU MẪU] Theo Nghị định 23/2015/NĐ-CP và Nghị định 280/2025/NĐ-CP, thủ tục Chứng thực bản sao từ bản chính và Chứng thực chữ ký không bắt buộc nộp đơn/tờ khai. Người dân có thể xem thông báo hướng dẫn trong mục Phiếu eForm (STT 19, 20).",
    publishedAt: "2026-11-20T09:00:00.000Z",
    isHighlighted: false,
    thumbnail: null,
    tags: ["chung-thuc", "huong-dan"],
  },
];
