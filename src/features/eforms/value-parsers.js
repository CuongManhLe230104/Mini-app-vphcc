/** Hai diện tích của tờ khai xây dựng; giữ tương thích dữ liệu chuỗi đã lưu. */
export function parseBuildArea(raw) {
  const text = String(raw ?? "").trim();
  const floor = text.match(/(?:tầng\s*1|trệt)[^0-9]*([0-9]+(?:[.,][0-9]+)?)/i);
  const total = text.match(/(?:tổng[^0-9]*sàn|sàn)[^0-9]*([0-9]+(?:[.,][0-9]+)?)/i);
  const parts = text.split(/\s*\/\s*/);
  const numberInPart = (part = "") =>
    part.replace(/tầng\s*1|m[²2]/gi, "").match(/[0-9]+(?:[.,][0-9]+)?/)?.[0] || "";

  return {
    floor1: floor?.[1] || (parts.length === 2 ? numberInPart(parts[0]) : ""),
    totalFloor: total?.[1] || (parts.length === 2 ? numberInPart(parts[1]) : ""),
  };
}
