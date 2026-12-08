import { useEffect, useState } from "react";

const FALLBACK_OFFSET = "calc(var(--zaui-safe-area-inset-top, 0px) + 48px)";

/**
 * Đo vị trí mép dưới của ZaUI Header (.zaui-header) đang hiển thị để hộp thoại không bị thanh tiêu đề cố định che mất.
 */
export function useHeaderOffset(active) {
  const [offset, setOffset] = useState(FALLBACK_OFFSET);

  useEffect(() => {
    if (!active || typeof document === "undefined") return undefined;

    const measure = () => {
      const headers = document.querySelectorAll(".zaui-header");
      let maxBottom = 0;
      headers.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.height > 0 && rect.bottom > maxBottom) {
          maxBottom = rect.bottom;
        }
      });
      setOffset(maxBottom > 0 ? `${Math.ceil(maxBottom)}px` : FALLBACK_OFFSET);
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [active]);

  return offset;
}
