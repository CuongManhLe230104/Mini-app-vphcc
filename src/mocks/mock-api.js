/**
 * [DỮ LIỆU MẪU] Bộ Mock API Router dùng để test toàn bộ Mini App mà không cần chạy backend MySQL/NestJS.
 */
import { CENTER_INFO } from "./center.js";
import { PROCEDURE_FIELDS, PROCEDURES } from "./procedures.js";
import { MOCK_NOTICES, getMockNoticesFilterMeta } from "./notices.js";
import { POSTS } from "./posts.js";
import { MOCK_FAQS } from "./faqs.js";
import {
  attachEformToAppointment,
  cancelMockAppointment,
  createMockAppointment,
  createMockEformSubmission,
  getMockEformDetail,
  getMockQueueAvailability,
  getMockQueueCatalog,
  getMockQueueMine,
  listMockEforms,
  listMockEformSubmissions,
  lookupMockQueueCode,
  recordMockFeedback,
  rescheduleMockAppointment,
  resetMockQueueAndEforms,
} from "./queue.js";

export function isMockModeEnabled(env = typeof import.meta !== "undefined" && import.meta.env ? import.meta.env : {}) {
  return Boolean(env?.DEV) && env?.VITE_USE_MOCK === "true";
}

export function resetAllMockData() {
  return resetMockQueueAndEforms();
}

function paginate(items, searchParams) {
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.max(1, Math.min(100, Number(searchParams.get("limit") || 20)));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const sliced = items.slice(start, start + limit);
  return {
    data: sliced,
    page,
    limit,
    total,
    totalPages,
    meta: { total, page, limit, totalPages },
  };
}

function parseJsonBody(rawBody) {
  if (!rawBody) return {};
  if (typeof rawBody === "object") return rawBody;
  try {
    return JSON.parse(rawBody);
  } catch {
    return {};
  }
}

export function createMockApiHandler({ delayMs = 40 } = {}) {
  if (typeof import.meta !== "undefined" && import.meta.env?.PROD) {
    throw new Error("Không được phép khởi tạo Mock API trong môi trường production.");
  }
  return async function mockApiHandler(method, rawPath, options = {}) {
    if (options?.signal?.aborted) {
      throw Object.assign(new Error("Yêu cầu đã bị hủy"), { name: "AbortError" });
    }
    if (delayMs > 0) {
      await new Promise((r) => setTimeout(r, delayMs));
    }

    const parsedUrl = new URL(rawPath, "https://mock.local");
    const pathname = parsedUrl.pathname;
    const sp = parsedUrl.searchParams;
    const body = parseJsonBody(options?.body);

    // 1. Thông tin Trung tâm
    if (method === "GET" && pathname === "/center") {
      return CENTER_INFO;
    }

    // 2. Tin tức / Hướng dẫn / Video
    if (method === "GET" && pathname === "/posts") {
      const search = (sp.get("search") || "").trim().toLowerCase();
      const type = (sp.get("type") || "").trim().toUpperCase();
      const filtered = POSTS.filter((p) => {
        if (type && p.type !== type) return false;
        if (search) {
          const hay = `${p.title} ${p.summary} ${p.content}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });
      return paginate(filtered, sp);
    }

    if (method === "GET" && pathname.startsWith("/posts/")) {
      const id = decodeURIComponent(pathname.slice("/posts/".length));
      const post = POSTS.find((p) => p.id === id);
      if (!post) throw Object.assign(new Error("Không tìm thấy bài viết"), { status: 404 });
      return post;
    }

    // 3. Thủ tục hành chính (41 TTHC)
    if (method === "GET" && pathname === "/procedures/fields") {
      return PROCEDURE_FIELDS;
    }

    if (method === "GET" && pathname === "/procedures") {
      const field = (sp.get("field") || "all").trim();
      const search = (sp.get("search") || "").trim().toLowerCase();
      const filtered = PROCEDURES.filter((proc) => {
        if (field && field !== "all" && proc.field?.slug !== field) return false;
        if (search) {
          const hay = `${proc.stt} ${proc.code} ${proc.name} ${proc.submission} ${proc.field?.label}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });
      return paginate(filtered, sp);
    }

    if (method === "GET" && pathname.startsWith("/procedures/")) {
      const id = decodeURIComponent(pathname.slice("/procedures/".length));
      const proc = PROCEDURES.find((p) => p.id === id || p.stt === id || p.code === id);
      if (!proc) throw Object.assign(new Error("Không tìm thấy thủ tục hành chính"), { status: 404 });
      const noticeLinks = MOCK_NOTICES.filter((n) =>
        (n.procedureLinks || []).some((l) => l.procedureId === proc.id),
      ).map((n, i) => ({
        id: `pnl-${proc.id}-${i}`,
        notice: {
          id: n.id,
          title: n.title,
          legalDocumentNumber: n.legalDocumentNumber,
          citedDateText: n.citedDateText,
          documents: n.documents,
        },
      }));
      return { ...proc, noticeLinks };
    }

    // 4. Niêm yết công khai
    if (method === "GET" && pathname === "/notices/filters/metadata") {
      return getMockNoticesFilterMeta();
    }

    if (method === "GET" && pathname === "/notices") {
      const search = (sp.get("search") || "").trim().toLowerCase();
      const noticeType = (sp.get("noticeType") || "").trim();
      const fieldTag = (sp.get("fieldTag") || "").trim();
      const managingAuthority = (sp.get("managingAuthority") || "").trim();
      const includeArchived = sp.get("includeArchived") !== "false";

      const filtered = MOCK_NOTICES.filter((n) => {
        if (!includeArchived && !n.isActive) return false;
        if (noticeType && n.noticeType !== noticeType) return false;
        if (fieldTag && fieldTag !== "all" && !(n.fieldTags || []).includes(fieldTag)) return false;
        if (managingAuthority && n.managingAuthority !== managingAuthority) return false;
        if (search) {
          const hay = `${n.legalDocumentNumber} ${n.title} ${n.summary}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });
      return paginate(filtered, sp);
    }

    if (method === "GET" && pathname.startsWith("/notices/")) {
      const id = decodeURIComponent(pathname.slice("/notices/".length));
      const notice = MOCK_NOTICES.find((n) => n.id === id);
      if (!notice) throw Object.assign(new Error("Không tìm thấy văn bản niêm yết"), { status: 404 });
      const procedureLinks = (notice.procedureLinks || [])
        .map((lnk) => {
          const proc = PROCEDURES.find((p) => p.id === lnk.procedureId);
          return proc
            ? {
                ...lnk,
                procedure: {
                  id: proc.id,
                  code: proc.code,
                  name: proc.name,
                  sourceUrl: proc.sourceUrl,
                },
              }
            : null;
        })
        .filter(Boolean);
      const relatedNotices = MOCK_NOTICES.filter((n) => n.id !== notice.id).slice(0, 3).map((n) => ({
        id: n.id,
        legalDocumentNumber: n.legalDocumentNumber,
        title: n.title,
      }));
      return { ...notice, procedureLinks, relatedNotices };
    }

    // 5. Câu hỏi thường gặp (FAQ)
    if (method === "GET" && pathname === "/faqs") {
      return MOCK_FAQS;
    }

    // 6. Gửi góp ý
    if (method === "POST" && pathname === "/feedback") {
      return recordMockFeedback(body);
    }

    // 7. Kho phiếu eForm (41 TTHC + phiếu đã điền)
    if (method === "GET" && pathname === "/eforms") {
      return listMockEforms({
        field: sp.get("field") || "all",
        search: sp.get("search") || "",
        interactiveOnly: sp.get("interactiveOnly") === "true",
        page: sp.get("page") || 1,
        limit: sp.get("limit") || 50,
      });
    }

    if (method === "GET" && pathname === "/eforms/submissions/mine") {
      return listMockEformSubmissions({
        procedureId: sp.get("procedureId") || "",
        fieldSlug: sp.get("field") || "all",
      });
    }

    if (method === "POST" && pathname === "/eforms/submissions") {
      return createMockEformSubmission(body);
    }

    if (method === "GET" && pathname.startsWith("/eforms/")) {
      const stt = decodeURIComponent(pathname.slice("/eforms/".length));
      return getMockEformDetail(stt);
    }

    // 8. Đặt lịch & Nhận số tích hợp eForm
    if (method === "GET" && pathname === "/queue/catalog") {
      return getMockQueueCatalog();
    }

    if (method === "GET" && pathname === "/queue/availability") {
      return getMockQueueAvailability(sp.get("fieldId") || "");
    }

    if (method === "GET" && pathname === "/queue/mine") {
      return getMockQueueMine();
    }

    if (method === "GET" && pathname.startsWith("/queue/lookup/")) {
      const code = decodeURIComponent(pathname.slice("/queue/lookup/".length));
      return lookupMockQueueCode(code);
    }

    if (method === "POST" && pathname === "/queue/appointments") {
      return createMockAppointment(body);
    }

    const cancelMatch = pathname.match(/^\/queue\/appointments\/([^/]+)\/cancel$/);
    if (method === "POST" && cancelMatch) {
      return cancelMockAppointment(decodeURIComponent(cancelMatch[1]));
    }

    const rescheduleMatch = pathname.match(/^\/queue\/appointments\/([^/]+)\/reschedule$/);
    if (method === "POST" && rescheduleMatch) {
      return rescheduleMockAppointment(decodeURIComponent(rescheduleMatch[1]), body);
    }

    const attachMatch = pathname.match(/^\/queue\/appointments\/([^/]+)\/attach-eform$/);
    if (method === "POST" && attachMatch) {
      return attachEformToAppointment(decodeURIComponent(attachMatch[1]), body?.eformSubmissionId);
    }

    // 9. Zalo Auth stub
    if (method === "POST" && pathname === "/auth/zalo") {
      return { accessToken: "mock-citizen-jwt-token" };
    }

    throw Object.assign(new Error(`Mock API chưa hỗ trợ endpoint: ${method} ${pathname}`), { status: 404 });
  };
}
