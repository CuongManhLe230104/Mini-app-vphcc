import { Icon, useSnackbar } from "zmp-ui";
import { isMockApiActive, resetMockApiData } from "../services/api";

export default function MockModeBanner({ onReset }) {
  const { openSnackbar } = useSnackbar();
  if (!isMockApiActive()) return null;

  const handleReset = () => {
    resetMockApiData();
    openSnackbar({ text: "Đã đặt lại dữ liệu mẫu mặc định.", type: "success" });
    if (typeof onReset === "function") {
      onReset();
    } else if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <div className="mx-4 mt-2 mb-1 px-3 py-2 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-2">
      <div className="flex flex-1 items-start gap-1.5 min-w-0">
        <Icon icon="zi-info-circle" className="text-amber-700 flex-shrink-0" size={16} />
        <span className="text-amber-900 text-base font-medium break-words">
          <span className="block">Chế độ thử nghiệm</span>
          <strong className="block">[DỮ LIỆU MẪU]</strong>
        </span>
      </div>
      <button
        type="button"
        onClick={handleReset}
        className="flex-shrink-0 whitespace-nowrap px-3 py-2 min-h-[44px] bg-white border border-amber-300 text-amber-900 rounded-lg text-sm font-semibold inline-flex items-center gap-1 active:opacity-75"
      >
        <Icon icon="zi-retry" size={14} />
        <span>Đặt lại</span>
      </button>
    </div>
  );
}
