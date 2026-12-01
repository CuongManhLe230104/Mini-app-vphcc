import { useLocation } from "react-router-dom";

const PAGE_TITLES = {
  "/":            "Tổng quan hệ thống",
  "/queue":       "Đặt lịch & Cấp số",
  "/feedback":    "Góp ý người dân",
  "/procedures":  "Thủ tục hành chính",
  "/posts":       "Tin tức & Hướng dẫn",
  "/notices":     "Niêm yết công khai",
  "/faqs":        "Câu hỏi thường gặp",
  "/center":      "Thông tin trung tâm",
  "/audit":       "Nhật ký thao tác",
};

const MINI_APP_URL =
  import.meta.env.VITE_MINI_APP_URL || "https://zalo.me/s/3708226520121857707/";

export default function Header() {
  const { pathname } = useLocation();
  const title = PAGE_TITLES[pathname] ?? "Quản trị";
  const todayText = new Date().toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return (
    <header className="admin-header">
      <div className="admin-header-inner">
        <h1 className="admin-header-title">{title}</h1>
        <div className="admin-header-right">
          <span style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)", marginRight: 8 }}>
            {todayText}
          </span>
          <a
            href={MINI_APP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost btn-sm"
          >
            Mở Mini App
          </a>
        </div>
      </div>
    </header>
  );
}


