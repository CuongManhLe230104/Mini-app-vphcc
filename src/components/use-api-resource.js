import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";

export function useApiResource(path, options = {}) {
  const { enabled = true, fetcher } = options;
  const activeFetcher = fetcher || api.get;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ path: null, data: null, loading: enabled, error: "" });
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (!enabled || !path) {
      setState({ path, data: null, loading: false, error: "" });
      return undefined;
    }
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    setState((prev) =>
      prev.path === path && prev.data !== null
        ? { ...prev, loading: false, error: "" }
        : { path, data: null, loading: true, error: "" },
    );
    activeFetcher(path, { signal: controller.signal })
      .then((data) => {
        if (active) setState({ path, data, loading: false, error: "" });
      })
      .catch((err) => {
        if (active) {
          const message =
            err.code === "OFFLINE"
              ? "Bạn đang mất kết nối mạng."
              : err.status === 404
              ? "Nội dung chưa có hoặc không còn được công khai."
              : "Không tải được dữ liệu. Vui lòng thử lại.";
          setState((prev) =>
            prev.path === path && prev.data !== null
              ? { ...prev, loading: false }
              : { path, data: null, loading: false, error: message },
          );
        }
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [path, attempt, enabled, activeFetcher]);

  useEffect(() => {
    if (!enabled) return undefined;
    const visible = () => {
      if (document.visibilityState === "visible") reload();
    };
    window.addEventListener("online", reload);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener("online", reload);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [reload, enabled]);

  if (!enabled) {
    return { data: null, loading: false, error: "", reload };
  }
  return { ...(state.path === path ? state : { data: null, loading: true, error: "" }), reload };
}
