import { Box, Header, Icon, Page, Text } from "zmp-ui";

/**
 * Màn hình thông báo khi chức năng Kho phiếu eForm chưa bật cờ triển khai trên backend.
 */
export default function EformUnderDevelopment({ title = "Kho phiếu eForm (PDF)" }) {
  return (
    <Page className="bg-gray-50 page-with-header">
      <Header title={title} showBackIcon />

      <div className="px-4 pt-5 pb-24 space-y-4">
        <Box className="bg-white rounded-2xl p-6 shadow-sm text-center space-y-4 border border-amber-100">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Icon icon="zi-file" size={32} />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
            <Icon icon="zi-info-circle" size={14} />
            <span>Chức năng đang phát triển</span>
          </div>

          <div className="space-y-2">
            <Text className="text-gray-900 font-bold text-lg leading-snug">
              Kho phiếu eForm trực tuyến đang được hoàn thiện
            </Text>
            <Text className="text-gray-600 text-base leading-relaxed">
              Trung tâm Phục vụ hành chính công xã Nghĩa Thành đang đồng bộ danh mục biểu mẫu chính thức và kết nối hệ thống tiếp nhận trực tuyến.
            </Text>
          </div>

          <div className="p-3.5 bg-blue-50 border border-blue-100 rounded-xl text-left text-base text-blue-900 space-y-1.5">
            <div className="font-bold">Hướng dẫn trong thời gian nâng cấp:</div>
            <div>• Xem danh mục thủ tục hành chính và nộp hồ sơ qua Cổng Dịch vụ công Quốc gia ngay tại ứng dụng.</div>
            <div>• Hoặc đến trực tiếp Trung tâm trong giờ hành chính để nhận tờ khai giấy và được hướng dẫn.</div>
          </div>
        </Box>
      </div>
    </Page>
  );
}
