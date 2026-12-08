// React core
import React from "react";
import { createRoot } from "react-dom/client";

// ZaUI stylesheet
import "zmp-ui/zaui.css";

// Tailwind stylesheet
import "./css/tailwind.scss";

// Your stylesheet
import "./css/app.scss";

// Expose app configuration
import appConfig from "../app-config.json";
if (!window.APP_CONFIG) {
  window.APP_CONFIG = appConfig;
}

// Mount the app
import Layout from "./components/layout";

async function bootstrap() {
  // Chỉ nạp dữ liệu mẫu bằng dynamic import trong môi trường DEV khi bật rõ VITE_USE_MOCK=true.
  // Khi chạy vite build (PROD), Vite tự động loại bỏ hoàn toàn nhánh này và thư mục src/mocks/.
  if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === "true") {
    const [{ setApiMockHandler }, { createMockApiHandler, resetAllMockData }] = await Promise.all([
      import("./services/api"),
      import("./mocks/mock-api"),
    ]);
    setApiMockHandler(createMockApiHandler(), { reset: resetAllMockData });
  }
  const root = createRoot(document.getElementById("app"));
  root.render(React.createElement(Layout));
}

bootstrap();
