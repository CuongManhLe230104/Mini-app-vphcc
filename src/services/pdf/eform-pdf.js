import { PDFDocument, degrees, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { getInteractiveSchema } from "../../features/eforms/schemas.js";
import { parseBuildArea } from "../../features/eforms/value-parsers.js";
import {
  COMMUNE_DISPLAY,
  COMMUNE_TITLE,
  OVERLAY_MAPS,
  PROVINCE_DISPLAY,
  RECEIVING_AGENCY_FULL,
  RECEIVING_AGENCY_SHORT,
  TEMPLATE_URLS,
} from "./eform-overlay-maps.js";

const tinosRegularUrl = new URL("../../assets/fonts/tinos-regular-vi.ttf", import.meta.url).href;
const tinosBoldUrl = new URL("../../assets/fonts/tinos-bold-vi.ttf", import.meta.url).href;

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN_X = 54;
const MARGIN_TOP = 50;
const MARGIN_BOTTOM = 54;
const CONTENT_WIDTH = A4_WIDTH - MARGIN_X * 2;

const COLOR_BLACK = rgb(0.06, 0.06, 0.08);
const COLOR_MUTED = rgb(0.42, 0.45, 0.5);
const COLOR_BLUE = rgb(0.05, 0.25, 0.62);
const COLOR_WHITE = rgb(1, 1, 1);
const COLOR_LINE = rgb(0.82, 0.85, 0.9);

let cachedFontsPromise = null;
const cachedTemplatesPromise = new Map();

async function loadDefaultFontBytes() {
  if (!cachedFontsPromise) {
    cachedFontsPromise = Promise.all([
      fetch(tinosRegularUrl).then((r) => {
        if (!r.ok) throw new Error("Không tải được font tiếng Việt Regular");
        return r.arrayBuffer();
      }),
      fetch(tinosBoldUrl).then((r) => {
        if (!r.ok) throw new Error("Không tải được font tiếng Việt Bold");
        return r.arrayBuffer();
      }),
    ]).then(([regular, bold]) => ({
      regular: new Uint8Array(regular),
      bold: new Uint8Array(bold),
    })).catch((error) => {
      cachedFontsPromise = null;
      throw error;
    });
  }
  return cachedFontsPromise;
}

async function loadTemplateBytes(stt, opts = {}) {
  if (opts.templateBytes) return opts.templateBytes;
  if (typeof opts.loadTemplateBytes === "function") {
    return opts.loadTemplateBytes(stt);
  }
  const url = TEMPLATE_URLS[stt];
  if (!url) return null;
  if (!cachedTemplatesPromise.has(stt)) {
    const p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`Không tải được biểu mẫu PDF #${stt}`);
      return r.arrayBuffer().then((buf) => new Uint8Array(buf));
    }).catch((error) => {
      cachedTemplatesPromise.delete(stt);
      throw error;
    });
    cachedTemplatesPromise.set(stt, p);
  }
  return cachedTemplatesPromise.get(stt);
}

function cleanValue(raw) {
  return String(raw ?? "")
    .replace(/\r\n/g, "\n")
    .trim();
}

function hasMockDataMarker(submission, opts = {}) {
  if (opts?.isMockData === true) return true;
  const code = String(submission?.submissionCode || "");
  if (/\[DỮ LIỆU MẪU\]|\[MẪU\]/i.test(code)) return true;
  return Object.values(submission?.values || {}).some((val) =>
    /\[DỮ LIỆU MẪU\]|\[MẪU\]/i.test(String(val ?? "")),
  );
}

/** Đóng dấu chìm rõ ràng trên mọi trang PDF khi xuất từ dữ liệu mẫu kiểm thử */
function drawMockWatermark(pdfDoc, font) {
  const watermarkText = "DỮ LIỆU MẪU — CHỈ DÙNG KIỂM THỬ";
  const color = rgb(0.78, 0.12, 0.12);
  for (const page of pdfDoc.getPages()) {
    const { width, height } = page.getSize();
    page.drawText(watermarkText, {
      x: Math.max(40, width * 0.14),
      y: height * 0.38,
      size: 26,
      font,
      color,
      opacity: 0.16,
      rotate: degrees(35),
    });
    page.drawText("[BẢN DỮ LIỆU MẪU — KHÔNG CÓ GIÁ TRỊ PHÁP LÝ]", {
      x: 42,
      y: height - 22,
      size: 8.5,
      font,
      color,
      opacity: 0.75,
    });
  }
}

function wrapText(text, font, fontSize, maxWidth) {
  const safe = String(text ?? "").replace(/\r\n/g, "\n");
  const paragraphs = safe.split("\n");
  const lines = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const w of words) {
      const candidate = current ? `${current} ${w}` : w;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (font.widthOfTextAtSize(w, fontSize) <= maxWidth) {
          current = w;
        } else {
          let chunk = "";
          for (const ch of w) {
            if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function fitFontSize(text, font, targetSize, minSize, maxWidth) {
  let size = targetSize;
  while (size > minSize && font.widthOfTextAtSize(text, size) > maxWidth) {
    size = Number((size - 0.5).toFixed(1));
  }
  if (font.widthOfTextAtSize(text, size) <= maxWidth) {
    return { text, size };
  }
  let clipped = text;
  while (clipped.length > 1 && font.widthOfTextAtSize(`${clipped}…`, size) > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return { text: clipped.length > 1 ? `${clipped.trimEnd()}…` : text, size };
}

function maskRect(page, x0, x1, y, padTop = 10.5, padBottom = 3.2) {
  if (x1 <= x0) return;
  page.drawRectangle({
    x: x0 - 0.5,
    y: y - padBottom,
    width: x1 - x0 + 1.0,
    height: padTop + padBottom,
    color: COLOR_WHITE,
  });
}

function maskAndDrawSingle(page, spec, rawText, fonts, opts = {}) {
  const val = cleanValue(rawText);
  if (!val || !spec) return;

  const font = spec.bold || opts.bold ? fonts.bold : fonts.regular;
  const targetSize = opts.size ?? spec.size ?? 12;
  const minSize = opts.minSize ?? spec.minSize ?? 8.5;
  const align = opts.align ?? spec.align ?? "left";
  const color = opts.color ?? COLOR_BLUE;
  const padX = align === "center" ? 0.5 : 2.5;

  const mX0 = spec.maskX0 ?? spec.x0;
  const mX1 = spec.maskX1 ?? spec.x1;
  if (opts.mask !== false) {
    maskRect(page, mX0, mX1, spec.y, Math.max(9.5, targetSize * 0.92), 3.0);
  }

  const maxW = Math.max(10, spec.x1 - spec.x0 - padX * 2);
  const fitted = fitFontSize(val.replace(/\s*\n+\s*/g, ", "), font, targetSize, minSize, maxW);
  const textW = font.widthOfTextAtSize(fitted.text, fitted.size);

  const x =
    align === "center"
      ? spec.x0 + (spec.x1 - spec.x0 - textW) / 2
      : spec.x0 + padX;

  page.drawText(fitted.text, {
    x,
    y: spec.y,
    size: fitted.size,
    font,
    color,
  });
}

function maskAndDrawMultiLine(page, slots, rawText, fonts, opts = {}) {
  const val = cleanValue(rawText);
  if (!val || !Array.isArray(slots) || slots.length === 0) return;

  const font = opts.bold ? fonts.bold : fonts.regular;
  const startSize = opts.size ?? 12;
  const minSize = opts.minSize ?? 9;
  const color = opts.color ?? COLOR_BLUE;
  const padX = 2.5;

  const layoutAtSize = (sz) => {
    let words = val.replace(/\n+/g, " ").split(/\s+/).filter(Boolean);
    const placed = [];
    for (let i = 0; i < slots.length && words.length > 0; i += 1) {
      const sl = slots[i];
      const maxW = Math.max(20, sl.x1 - sl.x0 - padX * 2);
      let line = "";
      let consumed = 0;
      for (const w of words) {
        const cand = line ? `${line} ${w}` : w;
        if (font.widthOfTextAtSize(cand, sz) <= maxW) {
          line = cand;
          consumed += 1;
        } else {
          break;
        }
      }
      if (consumed === 0) {
        // Cắt từ quá dài
        let chunk = "";
        for (const ch of words[0]) {
          if (font.widthOfTextAtSize(chunk + ch, sz) <= maxW) chunk += ch;
          else break;
        }
        line = chunk || words[0].slice(0, 1);
        words = [words[0].slice(line.length), ...words.slice(1)].filter(Boolean);
      } else {
        words = words.slice(consumed);
      }
      placed.push({ slot: sl, line });
    }
    return { placed, remaining: words };
  };

  let chosenSize = startSize;
  let result = layoutAtSize(chosenSize);
  while (result.remaining.length > 0 && chosenSize > minSize) {
    chosenSize = Number((chosenSize - 0.5).toFixed(1));
    result = layoutAtSize(chosenSize);
  }

  if (result.remaining.length > 0 && result.placed.length > 0) {
    const lastIdx = result.placed.length - 1;
    const lastSlot = result.placed[lastIdx].slot;
    const maxW = Math.max(20, lastSlot.x1 - lastSlot.x0 - padX * 2);
    let lastText = `${result.placed[lastIdx].line} ${result.remaining.join(" ")}`.trim();
    while (lastText.length > 1 && font.widthOfTextAtSize(`${lastText}…`, chosenSize) > maxW) {
      lastText = lastText.slice(0, -1);
    }
    result.placed[lastIdx].line = `${lastText.trimEnd()}…`;
  }

  for (const item of result.placed) {
    const { slot, line } = item;
    const mX0 = slot.maskX0 ?? slot.x0;
    const mX1 = slot.maskX1 ?? slot.x1;
    if (mX1 > mX0) {
      maskRect(page, mX0, mX1, slot.y, Math.max(9.5, chosenSize * 0.92), 3.0);
    }
    page.drawText(line, {
      x: slot.x0 + padX,
      y: slot.y,
      size: chosenSize,
      font,
      color,
    });
  }
}

function drawInCell(page, cell, rawText, fonts, opts = {}) {
  const val = cleanValue(rawText);
  if (!val || !cell) return;

  const font = opts.bold ? fonts.bold : fonts.regular;
  const targetSize = opts.size ?? 11.5;
  const minSize = opts.minSize ?? 7.5;
  const padX = opts.padX ?? 6;
  const padY = opts.padY ?? 4;
  const align = opts.align ?? "left";
  const vAlign = opts.vAlign ?? "center";
  const color = opts.color ?? COLOR_BLUE;

  const boxW = Math.max(12, cell.x1 - cell.x0 - padX * 2);
  const boxH = Math.max(10, cell.y1 - cell.y0 - padY * 2);

  let chosenSize = targetSize;
  let lines = wrapText(val, font, chosenSize, boxW);
  let lineGap = chosenSize * 1.24;

  while (chosenSize > minSize && lines.length * lineGap > boxH) {
    chosenSize = Number((chosenSize - 0.5).toFixed(1));
    lines = wrapText(val, font, chosenSize, boxW);
    lineGap = chosenSize * 1.24;
  }

  const maxLines = Math.max(1, Math.floor(boxH / lineGap));
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    const tail = lines[maxLines - 1];
    let clipped = tail;
    while (clipped.length > 1 && font.widthOfTextAtSize(`${clipped}…`, chosenSize) > boxW) {
      clipped = clipped.slice(0, -1);
    }
    lines[maxLines - 1] = `${clipped.trimEnd()}…`;
  }

  const blockH = (lines.length - 1) * lineGap + chosenSize * 0.72;
  let startY;
  if (vAlign === "top") {
    startY = cell.y1 - padY - chosenSize * 0.78;
  } else {
    startY = cell.y0 + (cell.y1 - cell.y0 + blockH) / 2 - chosenSize * 0.72;
  }

  lines.forEach((line, idx) => {
    const w = font.widthOfTextAtSize(line, chosenSize);
    const x = align === "center" ? cell.x0 + (cell.x1 - cell.x0 - w) / 2 : cell.x0 + padX;
    const y = startY - idx * lineGap;
    page.drawText(line, { x, y, size: chosenSize, font, color });
  });
}

function drawCheckboxX(page, box, fonts, size = 10.5) {
  if (!box) return;
  const w = fonts.bold.widthOfTextAtSize("X", size);
  const x = box.x0 + (box.x1 - box.x0 - w) / 2;
  const y = box.y0 + (box.y1 - box.y0 - size * 0.72) / 2 - 0.8;
  page.drawText("X", { x, y, size, font: fonts.bold, color: COLOR_BLUE });
}

function maskAndRecomposeLine(page, spec, segments, fonts) {
  if (!spec || !segments || segments.length === 0) return;
  const baseSize = spec.size ?? 11.5;
  const mX0 = spec.maskX0 ?? spec.x0;
  const mX1 = spec.maskX1 ?? spec.x1;
  maskRect(page, mX0, mX1, spec.y, Math.max(10, baseSize * 0.96), 3.4);

  const measure = (scale) =>
    segments.reduce((sum, seg) => {
      const f = seg.bold ? fonts.bold : fonts.regular;
      const sz = (seg.size ?? baseSize) * scale;
      return sum + f.widthOfTextAtSize(seg.text, sz);
    }, 0);

  const maxW = Math.max(20, spec.x1 - spec.x0 - 2);
  let scale = 1;
  while (scale > 0.7 && measure(scale) > maxW) {
    scale = Number((scale - 0.04).toFixed(2));
  }

  const totalW = measure(scale);
  let cursorX = spec.align === "center" ? spec.x0 + (spec.x1 - spec.x0 - totalW) / 2 : spec.x0;

  for (const seg of segments) {
    const f = seg.bold ? fonts.bold : fonts.regular;
    const sz = Number(((seg.size ?? baseSize) * scale).toFixed(1));
    page.drawText(seg.text, {
      x: cursorX,
      y: spec.y,
      size: sz,
      font: f,
      color: seg.color ?? COLOR_BLUE,
    });
    cursorX += f.widthOfTextAtSize(seg.text, sz);
  }
}

/* ================= CÁC HÀM PHÂN TÁCH DỮ LIỆU THÔNG MINH ================= */

function parseDobParts(raw) {
  const m = cleanValue(raw).match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})/);
  if (!m) return null;
  return {
    dd: m[1].padStart(2, "0"),
    mm: m[2].padStart(2, "0"),
    yyyy: m[3],
  };
}

const VI_DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];

function twoDigitsToWords(num) {
  if (num < 10) return VI_DIGITS[num];
  const tens = Math.floor(num / 10);
  const ones = num % 10;
  let res = tens === 1 ? "mười" : `${VI_DIGITS[tens]} mươi`;
  if (ones === 0) return res;
  if (ones === 1) return `${res} ${tens > 1 ? "mốt" : "một"}`;
  if (ones === 4 && tens > 1) return `${res} tư`;
  if (ones === 5) return `${res} lăm`;
  return `${res} ${VI_DIGITS[ones]}`;
}

function yearToWords(year) {
  const th = Math.floor(year / 1000);
  const h = Math.floor((year % 1000) / 100);
  const rem = year % 100;
  let out = `${VI_DIGITS[th]} nghìn`;
  if (h === 0 && rem === 0) return out;
  out += ` ${VI_DIGITS[h]} trăm`;
  if (rem === 0) return out;
  if (rem < 10) return `${out} linh ${VI_DIGITS[rem]}`;
  return `${out} ${twoDigitsToWords(rem)}`;
}

function dobToVietnameseWords(raw) {
  const parts = parseDobParts(raw);
  if (!parts) return "";
  const d = parseInt(parts.dd, 10);
  const m = parseInt(parts.mm, 10);
  const y = parseInt(parts.yyyy, 10);
  if (!d || !m || !y) return "";
  const monthWord = m === 1 ? "một" : m === 4 ? "tư" : twoDigitsToWords(m);
  return `Ngày ${twoDigitsToWords(d)} tháng ${monthWord} năm ${yearToWords(y)}`;
}

function getTodayParts() {
  const now = new Date();
  return {
    dd: String(now.getDate()).padStart(2, "0"),
    mm: String(now.getMonth() + 1).padStart(2, "0"),
    yyyy: String(now.getFullYear()),
  };
}

function splitMarriageTimes(raw) {
  const txt = cleanValue(raw);
  if (!txt) return { male: "", female: "" };
  const maleMatch = txt.match(/nam\s*:\s*([^\/|;]+)/i);
  const femaleMatch = txt.match(/nữ\s*:\s*([^\/|;]+)/i);
  if (maleMatch || femaleMatch) {
    return {
      male: (maleMatch?.[1] || "").trim(),
      female: (femaleMatch?.[1] || "").trim(),
    };
  }
  const parts = txt.split(/\s*[\/|;]\s*/).filter(Boolean);
  if (parts.length >= 2) {
    return { male: parts[0], female: parts[1] };
  }
  return { male: txt, female: txt };
}

function parseDeclarantInfo(raw) {
  const txt = cleanValue(raw);
  if (!txt || /^bản thân$/i.test(txt)) {
    return { isSelf: true, name: "", relation: "" };
  }
  const m = txt.match(/^(.+?)\s*\((.+)\)\s*$/);
  if (m) {
    const rel = m[2].trim();
    return {
      isSelf: false,
      name: m[1].trim(),
      relation: rel.charAt(0).toUpperCase() + rel.slice(1),
    };
  }
  return { isSelf: false, name: txt, relation: "Người khai hộ" };
}

function parseBankInfo(raw, fallbackHolder) {
  const txt = cleanValue(raw);
  if (!txt) return { accountNo: "", holderName: fallbackHolder || "", bankName: "" };
  let holderName = fallbackHolder || "";
  const holderMatch = txt.match(/Chủ\s*TK\s*:\s*([^)]+)/i);
  if (holderMatch) holderName = holderMatch[1].trim();

  const noHolder = txt.replace(/\(Chủ\s*TK\s*:[^)]*\)/gi, "").trim();
  const stkMatch = noHolder.match(/(?:STK|Số\s*TK|Số\s*tài\s*khoản)\s*[:.]?\s*([A-Za-z0-9\-]+)/i);
  const accountNo = stkMatch ? stkMatch[1].trim() : "";

  let bankName = noHolder
    .replace(/(?:STK|Số\s*TK|Số\s*tài\s*khoản)\s*[:.]?\s*[A-Za-z0-9\-]+/i, "")
    .replace(/^[\s—\-–,]+|[\s—\-–,]+$/g, "")
    .trim();

  if (!accountNo && !bankName) bankName = txt;
  return { accountNo, holderName, bankName };
}

function parseAddressParts(raw) {
  const txt = cleanValue(raw);
  if (!txt) return { detail: "", ward: "", province: "" };
  const segs = txt.split(/\s*,\s*/).filter(Boolean);
  let province = "";
  let ward = "";
  const detailParts = [];
  for (const s of segs) {
    if (/(tp\.?\s*hồ chí minh|thành phố hồ chí minh|tỉnh\s+)/i.test(s) && !province) {
      province = /tp\.?\s*hồ chí minh/i.test(s) ? PROVINCE_DISPLAY : s;
    } else if (/^(xã|phường|đặc khu|thị trấn)\s+/i.test(s) && !ward) {
      ward = s.charAt(0).toUpperCase() + s.slice(1);
    } else {
      detailParts.push(s);
    }
  }
  return {
    detail: detailParts.join(", ") || txt,
    ward: ward || COMMUNE_TITLE,
    province: province || PROVINCE_DISPLAY,
  };
}

function parseSiteLocation(raw) {
  const txt = cleanValue(raw);
  if (!txt) return null;
  const lotMatch = txt.match(/(thửa\s*(?:đất)?\s*(?:số)?\s*[^,]+(?:\s*,\s*tờ\s*(?:bản đồ)?\s*(?:số)?\s*[^,]+)?)/i);
  if (!lotMatch) return null;
  const lot = lotMatch[1].replace(/,\s*tờ bản đồ số\s*/i, ", tờ ").trim();
  const rest = txt.slice(lotMatch.index + lotMatch[0].length).replace(/^[\s,]+/, "");
  const addr = parseAddressParts(rest);
  const atText = addr.detail || rest;
  return {
    lot,
    atPlace: atText ? atText.charAt(0).toUpperCase() + atText.slice(1) : "",
    ward: addr.ward.replace(/^xã\s+/i, "").trim() || "Nghĩa Thành",
    province: addr.province || PROVINCE_DISPLAY,
  };
}

function parseFloorsAndHeight(raw) {
  const txt = cleanValue(raw);
  const h = txt.match(/(?:cao|chiều cao)[^0-9]*([0-9]+(?:[.,][0-9]+)?)/i);
  const fl = txt.match(/([0-9]+\s*tầng)/i);
  return {
    floors: fl?.[1] || txt,
    height: h?.[1] || "",
  };
}

function parseBusinessLines(raw) {
  const txt = cleanValue(raw);
  if (!txt) return [];
  const items = txt
    .split(/\n+|(?<=\));\s*|;\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  return items.slice(0, 6).map((item) => {
    const codeMatch = item.match(/\(([0-9]{4,5})\)\s*$/);
    if (codeMatch) {
      return {
        name: item.slice(0, codeMatch.index).trim(),
        code: codeMatch[1],
      };
    }
    return { name: item, code: "" };
  });
}

/* ================= CÁC HÀM PHỦ TỪNG BIỂU MẪU CHÍNH THỨC ================= */

function fillStt01(pdfDoc, v, fonts) {
  const pages = pdfDoc.getPages();
  const m0 = OVERLAY_MAPS["01"].p0;
  const p0 = pages[0];
  const today = getTodayParts();

  maskAndDrawSingle(p0, m0.kinhGui, RECEIVING_AGENCY_FULL, fonts);
  maskAndDrawSingle(p0, m0.requesterName, cleanValue(v.requesterName).toUpperCase(), fonts);

  const reqAddr = cleanValue(v.requesterAddress);
  if (reqAddr) maskAndDrawMultiLine(p0, m0.requesterAddress, reqAddr, fonts, { size: 12, minSize: 9.5 });

  const idParts = [];
  if (cleanValue(v.requesterId)) idParts.push(`Căn cước công dân số ${cleanValue(v.requesterId)}`);
  if (cleanValue(v.requesterPhone)) idParts.push(`SĐT: ${cleanValue(v.requesterPhone)}`);
  if (idParts.length > 0) {
    maskAndDrawMultiLine(p0, m0.requesterIdLines, idParts.join(" — "), fonts, { size: 12, minSize: 9.5 });
  }

  maskAndDrawSingle(p0, m0.relationToChild, v.relationToChild, fonts);
  maskAndDrawSingle(p0, m0.childName, cleanValue(v.childName).toUpperCase(), fonts);
  maskAndDrawSingle(p0, m0.childDob, v.childDob, fonts);

  const dobWords = dobToVietnameseWords(v.childDob);
  if (dobWords) maskAndDrawMultiLine(p0, m0.childDobWords, dobWords, fonts, { size: 11.5, minSize: 9.5 });

  maskAndDrawSingle(p0, m0.childGender, v.childGender, fonts);

  const birthPlace = cleanValue(v.birthPlace);
  if (birthPlace) maskAndDrawMultiLine(p0, m0.birthPlace, birthPlace, fonts, { size: 12, minSize: 9.5 });

  maskAndDrawSingle(p0, m0.motherName, cleanValue(v.motherName).toUpperCase(), fonts);
  maskAndDrawSingle(p0, m0.fatherName, cleanValue(v.fatherName).toUpperCase(), fonts);

  maskAndDrawSingle(p0, m0.place, COMMUNE_DISPLAY, fonts);
  maskAndDrawSingle(p0, m0.day, today.dd, fonts);
  maskAndDrawSingle(p0, m0.month, today.mm, fonts);
  maskAndDrawSingle(p0, m0.year, today.yyyy, fonts);

  if (pages[1]) {
    maskAndDrawSingle(pages[1], OVERLAY_MAPS["01"].p1.signature, cleanValue(v.requesterName), fonts);
  }
}

function fillStt02(pdfDoc, v, fonts) {
  const p0 = pdfDoc.getPages()[0];
  const m0 = OVERLAY_MAPS["02"].p0;
  const today = getTodayParts();
  const times = splitMarriageTimes(v.marriageTimes);
  const phone = cleanValue(v.contactPhone);

  maskAndDrawSingle(p0, m0.kinhGui, RECEIVING_AGENCY_SHORT, fonts);

  const colF = m0.tableCols.female;
  const colM = m0.tableCols.male;
  const r = m0.tableRows;

  // Bên nữ
  drawInCell(p0, { ...colF, ...r.fullName }, cleanValue(v.femaleName).toUpperCase(), fonts, {
    bold: true,
    size: 12,
    minSize: 9,
  });
  drawInCell(p0, { ...colF, ...r.dob }, v.femaleDob, fonts, { size: 11.5 });
  drawInCell(p0, { ...colF, ...r.address }, v.femaleAddress, fonts, { size: 10.5, minSize: 8 });
  const femaleIdTxt = cleanValue(v.femaleId)
    ? `CCCD số: ${cleanValue(v.femaleId)}${phone ? `\nSĐT: ${phone}` : ""}`
    : "";
  drawInCell(p0, { ...colF, ...r.idDoc }, femaleIdTxt, fonts, { size: 10.5, minSize: 8 });
  drawInCell(p0, { ...colF, ...r.times }, times.female, fonts, { size: 11.5, minSize: 9 });

  // Bên nam
  drawInCell(p0, { ...colM, ...r.fullName }, cleanValue(v.maleName).toUpperCase(), fonts, {
    bold: true,
    size: 12,
    minSize: 9,
  });
  drawInCell(p0, { ...colM, ...r.dob }, v.maleDob, fonts, { size: 11.5 });
  drawInCell(p0, { ...colM, ...r.address }, v.maleAddress, fonts, { size: 10.5, minSize: 8 });
  const maleIdTxt = cleanValue(v.maleId)
    ? `CCCD số: ${cleanValue(v.maleId)}${phone ? `\nSĐT: ${phone}` : ""}`
    : "";
  drawInCell(p0, { ...colM, ...r.idDoc }, maleIdTxt, fonts, { size: 10.5, minSize: 8 });
  drawInCell(p0, { ...colM, ...r.times }, times.male, fonts, { size: 11.5, minSize: 9 });

  maskAndDrawSingle(p0, m0.place, COMMUNE_TITLE, fonts);
  maskAndDrawSingle(p0, m0.day, today.dd, fonts);
  maskAndDrawSingle(p0, m0.month, today.mm, fonts);
  maskAndDrawSingle(p0, m0.year, today.yyyy, fonts);

  maskAndDrawSingle(p0, m0.femaleSign, cleanValue(v.femaleName), fonts);
  maskAndDrawSingle(p0, m0.maleSign, cleanValue(v.maleName), fonts);
}

function fillStt12(pdfDoc, v, fonts) {
  const pages = pdfDoc.getPages();
  const m0 = OVERLAY_MAPS["12"].p0;
  const p0 = pages[0];
  const today = getTodayParts();

  const fullNameUpper = cleanValue(v.requesterName).toUpperCase();
  const resHistory = cleanValue(v.residenceHistory);
  const idNum = cleanValue(v.idNumber);
  const phone = cleanValue(v.requesterPhone);
  const idWithPhone = idNum
    ? `Căn cước công dân số ${idNum}${phone ? ` (SĐT: ${phone})` : ""}`
    : "";

  maskAndDrawSingle(p0, m0.kinhGui, RECEIVING_AGENCY_FULL, fonts);
  maskAndDrawSingle(p0, m0.requesterName, fullNameUpper, fonts);
  maskAndDrawSingle(p0, m0.requesterDob, v.dob, fonts);
  if (resHistory) maskAndDrawMultiLine(p0, m0.requesterAddress, resHistory, fonts, { size: 11.5, minSize: 9 });
  if (idWithPhone) maskAndDrawMultiLine(p0, m0.requesterIdLines, idWithPhone, fonts, { size: 11.5, minSize: 9 });
  maskAndDrawSingle(p0, m0.relation, "Bản thân", fonts);

  maskAndDrawSingle(p0, m0.subjectName, fullNameUpper, fonts);
  maskAndDrawSingle(p0, m0.subjectDob, v.dob, fonts);
  if (resHistory) maskAndDrawMultiLine(p0, m0.subjectAddress, resHistory, fonts, { size: 11.5, minSize: 9 });
  if (idNum) maskAndDrawMultiLine(p0, m0.subjectIdLines, `Căn cước công dân số ${idNum}`, fonts, { size: 11.5, minSize: 9 });

  if (cleanValue(v.maritalStatus)) {
    maskAndDrawMultiLine(p0, m0.maritalStatus, v.maritalStatus, fonts, { size: 12, minSize: 9.5 });
  }
  if (cleanValue(v.purpose)) {
    maskAndDrawMultiLine(p0, m0.purpose, v.purpose, fonts, { size: 12, minSize: 9.5 });
  }

  maskAndDrawSingle(p0, m0.place, COMMUNE_DISPLAY, fonts);
  maskAndDrawSingle(p0, m0.day, today.dd, fonts);
  maskAndDrawSingle(p0, m0.month, today.mm, fonts);
  maskAndDrawSingle(p0, m0.year, today.yyyy, fonts);

  if (pages[1]) {
    maskAndDrawSingle(pages[1], OVERLAY_MAPS["12"].p1.signature, cleanValue(v.requesterName), fonts);
  }
}

function fillStt23(pdfDoc, v, fonts) {
  const pages = pdfDoc.getPages();
  const m = OVERLAY_MAPS["23"];
  const p0 = pages[0];
  const today = getTodayParts();

  drawCheckboxX(p0, m.p0.boxPensionSocial, fonts);
  maskAndDrawSingle(p0, m.p0.kinhGui, "Nghĩa Thành, TP. HCM", fonts);
  maskAndDrawSingle(p0, m.p0.applicantName, cleanValue(v.applicantName).toUpperCase(), fonts);
  maskAndDrawSingle(p0, m.p0.applicantId, v.applicantId, fonts);

  const dob = parseDobParts(v.applicantDob);
  if (dob) {
    maskAndDrawSingle(p0, m.p0.dobDay, dob.dd, fonts);
    maskAndDrawSingle(p0, m.p0.dobMonth, dob.mm, fonts);
    maskAndDrawSingle(p0, m.p0.dobYear, dob.yyyy, fonts);
  }
  maskAndDrawSingle(p0, m.p0.residence, v.residence, fonts);
  maskAndDrawSingle(p0, m.p0.currentAddress, v.residence, fonts);
  maskAndDrawSingle(p0, m.p0.contactPhone, v.contactPhone, fonts);

  const declarant = parseDeclarantInfo(v.declarantInfo);
  if (pages[1] && !declarant.isSelf && declarant.name) {
    maskAndDrawSingle(pages[1], m.p1.guardianName, declarant.name.toUpperCase(), fonts);
    maskAndDrawSingle(pages[1], m.p1.guardianPhone, v.contactPhone, fonts);
    maskAndDrawSingle(pages[1], m.p1.guardianRelation, declarant.relation, fonts);
  }

  if (pages[4]) {
    const p4 = pages[4];
    const elig = cleanValue(v.eligibilityGroup);
    if (elig) {
      drawCheckboxX(p4, /70/.test(elig) ? m.p4.boxAge70 : m.p4.boxAge75, fonts);
    }
    maskAndDrawSingle(p4, m.p4.receiverName, cleanValue(v.applicantName).toUpperCase(), fonts);
    maskAndDrawSingle(p4, m.p4.receiverId, v.applicantId, fonts);
    maskAndDrawSingle(p4, m.p4.receiverResidence, v.residence, fonts);

    const pay = cleanValue(v.paymentMethod);
    if (/tiền mặt/i.test(pay)) {
      drawCheckboxX(p4, m.p4.boxCash, fonts);
    } else if (pay) {
      drawCheckboxX(p4, m.p4.boxBank, fonts);
      const bank = parseBankInfo(v.bankInfo, cleanValue(v.applicantName));
      maskAndDrawSingle(p4, m.p4.bankAccountNo, bank.accountNo, fonts);
      maskAndDrawSingle(p4, m.p4.bankHolder, bank.holderName.toUpperCase(), fonts);
      maskAndDrawSingle(p4, m.p4.bankName, bank.bankName, fonts);
    }
  }

  if (pages[5]) {
    const p5 = pages[5];
    maskAndRecomposeLine(
      p5,
      m.p5.dateLine,
      [
        { text: "Nghĩa Thành, ngày ", color: COLOR_BLACK },
        { text: today.dd, bold: true },
        { text: " tháng ", color: COLOR_BLACK },
        { text: today.mm, bold: true },
        { text: " năm ", color: COLOR_BLACK },
        { text: today.yyyy, bold: true },
      ],
      fonts,
    );
    const signer = cleanValue(declarant.isSelf ? v.applicantName : declarant.name || v.applicantName);
    if (signer) {
      const fitted = fitFontSize(signer, fonts.bold, 12, 9.5, 160);
      const w = fonts.bold.widthOfTextAtSize(fitted.text, fitted.size);
      p5.drawText(fitted.text, {
        x: m.p5.signatureCenterX - w / 2,
        y: m.p5.signatureY,
        size: fitted.size,
        font: fonts.bold,
        color: COLOR_BLUE,
      });
    }
  }
}

function fillStt34(pdfDoc, v, fonts) {
  const pages = pdfDoc.getPages();
  const m = OVERLAY_MAPS["34"];
  const p0 = pages[0];
  const today = getTodayParts();

  maskAndDrawSingle(p0, m.p0.kinhGui, RECEIVING_AGENCY_SHORT, fonts);

  const invName = cleanValue(v.investorName).toUpperCase();
  const invId = cleanValue(v.investorId);
  if (invName || invId) {
    const segs = [];
    if (invName) segs.push({ text: ` ${invName}`, bold: true });
    if (invId) {
      segs.push({ text: "; Số ĐDCN/MSDN: ", color: COLOR_BLACK });
      segs.push({ text: invId, bold: true });
    }
    maskAndRecomposeLine(p0, m.p0.investorLine, segs, fonts);
  }

  maskAndDrawSingle(p0, m.p0.investorPhone, v.investorPhone, fonts);
  const invAddr = cleanValue(v.investorAddress);
  if (invAddr) {
    maskAndRecomposeLine(
      p0,
      { ...m.p0.investorAddressNote, maskX0: 56.6, maskX1: 56.6 },
      [
        { text: "- Địa chỉ liên hệ: ", color: COLOR_BLACK },
        { text: invAddr, bold: true },
      ],
      fonts,
    );
  }

  const parsedSite = parseSiteLocation(v.siteLocation);
  if (parsedSite) {
    maskAndDrawSingle(p0, m.p0.lotNo, parsedSite.lot, fonts);
    maskAndDrawSingle(p0, m.p0.atPlace, parsedSite.atPlace, fonts);
    maskAndDrawSingle(p0, m.p0.ward, parsedSite.ward, fonts);
    maskAndDrawSingle(p0, m.p0.province, parsedSite.province, fonts);
  } else if (cleanValue(v.siteLocation)) {
    maskAndDrawMultiLine(
      p0,
      [
        { x0: 76.1, x1: 556.0, maskX1: 479.0, y: 440.5 },
        { x0: 82.1, x1: 556.0, maskX1: 273.0, y: 426.4 },
      ],
      v.siteLocation,
      fonts,
      { size: 11, minSize: 8.5 },
    );
  }

  const projectType = cleanValue(v.projectType);
  const isHouse = !projectType || /nhà ở riêng lẻ/i.test(projectType);
  const area = parseBuildArea(v.buildArea);
  const fh = parseFloorsAndHeight(v.floorsAndHeight);

  if (isHouse && pages[1]) {
    const p1 = pages[1];
    if (projectType) maskAndDrawSingle(p1, m.p1.houseLevel, projectType, fonts);
    if (area.floor1) maskAndDrawSingle(p1, m.p1.floor1Area, area.floor1, fonts);
    if (area.totalFloor) maskAndDrawSingle(p1, m.p1.totalFloorArea, area.totalFloor, fonts);
    if (fh.height) maskAndDrawSingle(p1, m.p1.houseHeight, fh.height, fonts);
    const floorsVal = cleanValue(v.floorsAndHeight);
    if (floorsVal) {
      maskAndDrawSingle(p1, { ...m.p1.houseFloorsNote, maskX0: 68, maskX1: 68 }, floorsVal, fonts);
    }
  } else {
    maskAndDrawSingle(p0, m.p0.otherProjectType, projectType, fonts);
    if (area.floor1) maskAndDrawSingle(p0, m.p0.otherBuildArea, area.floor1, fonts);
    if (pages[1]) {
      const p1 = pages[1];
      if (area.totalFloor) maskAndDrawSingle(p1, m.p1.otherTotalFloor, area.totalFloor, fonts);
      if (fh.height) maskAndDrawSingle(p1, m.p1.otherHeight, fh.height, fonts);
      if (fh.floors) maskAndDrawSingle(p1, m.p1.otherFloors, fh.floors, fonts);
    }
  }

  if (pages[3]) {
    const p3 = pages[3];
    const dur = cleanValue(v.requestedDuration);
    if (dur) {
      if (/^\d{1,3}$/.test(dur)) {
        maskAndDrawSingle(p3, m.p3.durationShort, dur, fonts);
      } else {
        maskAndDrawMultiLine(p3, m.p3.durationLongSlots, dur, fonts, { size: 11, minSize: 9, bold: true });
      }
    }

    maskAndRecomposeLine(
      p3,
      m.p3.dateLine,
      [
        { text: "Nghĩa Thành, ngày ", color: COLOR_BLACK },
        { text: today.dd, bold: true },
        { text: " tháng ", color: COLOR_BLACK },
        { text: today.mm, bold: true },
        { text: " năm ", color: COLOR_BLACK },
        { text: today.yyyy, bold: true },
      ],
      fonts,
    );

    const signer = cleanValue(v.investorName);
    if (signer) {
      const fitted = fitFontSize(signer, fonts.bold, 12, 9.5, 190);
      const w = fonts.bold.widthOfTextAtSize(fitted.text, fitted.size);
      p3.drawText(fitted.text, {
        x: m.p3.signatureCenterX - w / 2,
        y: m.p3.signatureY,
        size: fitted.size,
        font: fonts.bold,
        color: COLOR_BLUE,
      });
    }
  }
}

function fillStt38(pdfDoc, v, fonts) {
  const pages = pdfDoc.getPages();
  const m = OVERLAY_MAPS["38"];
  const p0 = pages[0];
  const today = getTodayParts();

  maskAndRecomposeLine(
    p0,
    m.p0.dateLine,
    [
      { text: "Nghĩa Thành, ngày ", color: COLOR_BLACK },
      { text: today.dd, bold: true },
      { text: " tháng ", color: COLOR_BLACK },
      { text: today.mm, bold: true },
      { text: " năm ", color: COLOR_BLACK },
      { text: today.yyyy, bold: true },
    ],
    fonts,
  );

  maskAndDrawSingle(p0, m.p0.ownerName, cleanValue(v.ownerName).toUpperCase(), fonts);
  const dob = parseDobParts(v.ownerDob);
  if (dob) {
    maskAndDrawSingle(p0, m.p0.dobDay, dob.dd, fonts);
    maskAndDrawSingle(p0, m.p0.dobMonth, dob.mm, fonts);
    maskAndDrawSingle(p0, m.p0.dobYear, dob.yyyy, fonts);
  }
  maskAndDrawSingle(p0, m.p0.ownerId, v.ownerId, fonts);
  maskAndDrawSingle(p0, m.p0.ownerPhone, v.ownerPhone, fonts);

  if (pages[1]) {
    const p1 = pages[1];
    const m1 = m.p1;
    if (cleanValue(v.businessName)) {
      maskRect(p1, m1.businessNameMaskTop.x0, m1.businessNameMaskTop.x1, m1.businessNameMaskTop.y, 10, 3);
      maskAndDrawSingle(p1, m1.businessName, cleanValue(v.businessName).toUpperCase(), fonts);
    }

    if (cleanValue(v.businessAddress)) {
      const addr = parseAddressParts(v.businessAddress);
      maskRect(p1, m1.addressMaskTop.x0, m1.addressMaskTop.x1, m1.addressMaskTop.y, 10, 3);
      maskAndDrawSingle(p1, m1.addressDetail, addr.detail, fonts);
      maskAndDrawSingle(p1, m1.addressWard, addr.ward, fonts);
      maskAndDrawSingle(p1, m1.addressProvince, addr.province, fonts);
    }

    maskAndDrawSingle(p1, m1.businessPhone, v.ownerPhone, fonts);

    const lines = parseBusinessLines(v.businessLines);
    lines.forEach((item, idx) => {
      const rowY = m1.tableRows[idx];
      if (!rowY) return;
      drawInCell(p1, { ...m1.tableCols.stt, ...rowY }, String(idx + 1), fonts, {
        align: "center",
        size: 11,
      });
      drawInCell(p1, { ...m1.tableCols.name, ...rowY }, item.name, fonts, {
        size: 10.5,
        minSize: 7.5,
        padX: 5,
        padY: 3,
      });
      if (item.code) {
        drawInCell(p1, { ...m1.tableCols.code, ...rowY }, item.code, fonts, {
          align: "center",
          bold: true,
          size: 10.5,
        });
      }
      if (idx === 0) {
        drawInCell(p1, { ...m1.tableCols.main, ...rowY }, "X", fonts, {
          align: "center",
          bold: true,
          size: 12,
        });
      }
    });

    maskAndDrawSingle(p1, m1.capital, v.capital, fonts);
  }

  if (pages[2]) {
    const emp = cleanValue(v.employeesCount);
    if (emp) {
      const empDisplay = /^\d+$/.test(emp) ? `${emp} người` : emp;
      maskAndDrawSingle(pages[2], m.p2.employeesCount, empDisplay, fonts);
    }
  }

  if (pages[3]) {
    const signer = cleanValue(v.ownerName);
    if (signer) {
      const fitted = fitFontSize(signer, fonts.bold, 12.5, 9.5, 175);
      const w = fonts.bold.widthOfTextAtSize(fitted.text, fitted.size);
      pages[3].drawText(fitted.text, {
        x: m.p3.signatureCenterX - w / 2,
        y: m.p3.signatureY,
        size: fitted.size,
        font: fonts.bold,
        color: COLOR_BLUE,
      });
    }
  }
}

const TEMPLATE_FILLERS = {
  "01": fillStt01,
  "02": fillStt02,
  "12": fillStt12,
  "23": fillStt23,
  "34": fillStt34,
  "38": fillStt38,
};

async function generateFallbackSummaryPdf(submission, fontBytes, opts = {}) {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);
  const fontRegular = await pdfDoc.embedFont(fontBytes.regular, { subset: true });
  const fontBold = await pdfDoc.embedFont(fontBytes.bold, { subset: true });

  const schema = getInteractiveSchema(submission.stt);
  const fields = schema?.fields || [];

  let page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  let y = A4_HEIGHT - MARGIN_TOP;
  const drawCentered = (text, yy, font, size, color = COLOR_BLACK) => {
    const w = font.widthOfTextAtSize(text, size);
    page.drawText(text, { x: Math.max(MARGIN_X, (A4_WIDTH - w) / 2), y: yy, size, font, color });
  };

  drawCentered("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", y, fontBold, 12.5);
  y -= 17;
  drawCentered("Độc lập - Tự do - Hạnh phúc", y, fontBold, 12);
  y -= 26;
  for (const tl of wrapText(String(submission.formTitle || "PHIẾU ĐỀ NGHỊ GIẢI QUYẾT TTHC").toUpperCase(), fontBold, 13.5, CONTENT_WIDTH)) {
    drawCentered(tl, y, fontBold, 13.5);
    y -= 19;
  }
  y -= 12;

  const rows =
    fields.length > 0
      ? fields.map((f, idx) => ({
          label: `${idx + 1}. ${f.label}:`,
          val: cleanValue(submission.values?.[f.key]) || "..................................................",
        }))
      : Object.entries(submission.values || {}).map(([k, v], idx) => ({
          label: `${idx + 1}. ${k}:`,
          val: cleanValue(v) || "—",
        }));

  for (const row of rows) {
    if (y < MARGIN_BOTTOM + 48) {
      page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
      y = A4_HEIGHT - MARGIN_TOP;
    }
    for (const ll of wrapText(row.label, fontRegular, 11.5, CONTENT_WIDTH)) {
      page.drawText(ll, { x: MARGIN_X, y, size: 11.5, font: fontRegular, color: COLOR_BLACK });
      y -= 15.5;
    }
    for (const vl of wrapText(row.val, fontBold, 12, CONTENT_WIDTH - 14)) {
      page.drawText(vl, { x: MARGIN_X + 14, y, size: 12, font: fontBold, color: COLOR_BLUE });
      y -= 16.5;
    }
    page.drawLine({
      start: { x: MARGIN_X, y: y + 7 },
      end: { x: A4_WIDTH - MARGIN_X, y: y + 7 },
      thickness: 0.4,
      color: COLOR_LINE,
      dashArray: [2, 2],
    });
    y -= 6;
  }

  if (hasMockDataMarker(submission, opts)) {
    drawMockWatermark(pdfDoc, fontBold);
  }

  return pdfDoc.save();
}

/**
 * Tạo tệp PDF chính thức bằng cách nạp mẫu PDF trống chuẩn quốc gia và phủ chữ người dân đã điền.
 */
export async function generateFilledEformPdfBytes(submission, opts = {}) {
  if (!submission) throw new Error("Thiếu dữ liệu phiếu eForm để tạo PDF");

  const fontBytes =
    opts.regularFontBytes && opts.boldFontBytes
      ? { regular: opts.regularFontBytes, bold: opts.boldFontBytes }
      : await loadDefaultFontBytes();

  const stt = String(submission.stt || "").trim().padStart(2, "0");
  const filler = TEMPLATE_FILLERS[stt];
  const templateBytes = filler ? await loadTemplateBytes(stt, opts) : null;

  if (!filler || !templateBytes) {
    return generateFallbackSummaryPdf(submission, fontBytes, opts);
  }

  const pdfDoc = await PDFDocument.load(templateBytes);
  pdfDoc.registerFontkit(fontkit);

  const regular = await pdfDoc.embedFont(fontBytes.regular, { subset: true });
  const bold = await pdfDoc.embedFont(fontBytes.bold, { subset: true });

  filler(pdfDoc, submission.values || {}, { regular, bold });

  if (hasMockDataMarker(submission, opts)) {
    drawMockWatermark(pdfDoc, bold);
  }

  return pdfDoc.save();
}

/**
 * Tạo và kích hoạt tải/chia sẻ tệp PDF điền sẵn thông qua lớp dịch vụ Zalo (tương thích cả trình duyệt và WebView).
 */
export async function downloadFilledEformPdf(submission, opts = {}) {
  const pdfBytes = opts.pdfBytes || (await generateFilledEformPdfBytes(submission, opts));
  const safeCode = String(submission?.submissionCode || `STT${submission?.stt || "00"}`).replace(
    /[^A-Za-z0-9_-]/g,
    "_",
  );
  const filename = `Phieu_eForm_${safeCode}.pdf`;
  let mode = "noop";

  if (typeof window !== "undefined" && typeof document !== "undefined") {
    const { savePdfFile } = await import("../zalo/index.js");
    const res = await savePdfFile(pdfBytes, filename);
    mode = res.mode;
  }

  return { filename, byteLength: pdfBytes.byteLength, pdfBytes, mode };
}
