/**
 * [DỮ LIỆU MẪU] Kho dữ liệu stateful giả lập luồng Đặt lịch, Cấp số & Phiếu eForm
 * Lưu bền vào localStorage (nếu có) và tự động fallback sang bộ nhớ RAM trong môi trường Node test.
 */
import {
  EFORMS_LIST,
  EFORM_DRIVE_SUMMARY,
  EFORM_FIELDS,
  getEformByCode,
  getEformByProcedureId,
  getEformByStt,
  getInteractiveSchema,
  validateEformValues,
} from "./eforms.js";

const STORAGE_KEY = "nt_mock_vphcc_state_v2";
const SLOT_MINUTES = 30;
const SLOT_CAPACITY = 2;
const DAILY_CAPACITY = 20;
const APPOINTMENT_QUOTA = 14;

const MORNING_SLOTS = ["07:30", "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00"];
const AFTERNOON_SLOTS = ["13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30"];

const COUNTER_DEFS = [
  {
    id: "counter-q1",
    code: "Q1",
    name: "Tư pháp – Hộ tịch & Chứng thực",
    description: "[DỮ LIỆU MẪU] Tiếp nhận hồ sơ Hộ tịch (STT 01–18) và Chứng thực (STT 19–20)",
    fieldSlugs: ["civil", "certification"],
  },
  {
    id: "counter-q2",
    code: "Q2",
    name: "Hộ kinh doanh – Môi trường",
    description: "[DỮ LIỆU MẪU] Tiếp nhận hồ sơ Đăng ký hộ kinh doanh (STT 37–41)",
    fieldSlugs: ["business-household"],
  },
  {
    id: "counter-q3",
    code: "Q3",
    name: "Đất đai – Quy hoạch – Xây dựng",
    description: "[DỮ LIỆU MẪU] Tiếp nhận hồ sơ Đất đai (STT 28–32) và Xây dựng & Quy hoạch (STT 33–36)",
    fieldSlugs: ["land", "construction-planning"],
  },
  {
    id: "counter-q4",
    code: "Q4",
    name: "Văn hóa – Giáo dục – Y tế – Xã hội",
    description: "[DỮ LIỆU MẪU] Tiếp nhận hồ sơ Người có công, Bảo trợ xã hội (STT 21–25) và Giáo dục – TDTT (STT 26–27)",
    fieldSlugs: ["social-welfare", "education-sports"],
  },
];

let memoryState = null;

function getVnNowParts(now = new Date()) {
  const vnMs = now.getTime() + 7 * 60 * 60 * 1000;
  const d = new Date(vnMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const minutesOfDay = d.getUTCHours() * 60 + d.getUTCMinutes();
  return {
    dateStr: `${year}-${month}-${day}`,
    minutesOfDay,
    weekday: d.getUTCDay(),
  };
}

function addDaysToDateStr(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return {
    date: `${yy}-${mm}-${dd}`,
    weekday: dt.getUTCDay(),
  };
}

function formatSlotRange(slotStart, slotMinutes = SLOT_MINUTES) {
  const [h, m] = String(slotStart).split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return slotStart;
  const end = Math.min(24 * 60 - 1, h * 60 + m + slotMinutes);
  return `${slotStart} – ${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
}

function getSlotsForWeekday(weekday) {
  if (weekday === 0) return []; // Chủ Nhật nghỉ
  if (weekday === 6) return [...MORNING_SLOTS]; // Thứ Bảy làm buổi sáng
  return [...MORNING_SLOTS, ...AFTERNOON_SLOTS];
}

function findNextWorkingDate(todayStr, minOffsetDays = 1) {
  for (let i = minOffsetDays; i <= 14; i++) {
    const info = addDaysToDateStr(todayStr, i);
    if (info.weekday !== 0) return info.date;
  }
  return addDaysToDateStr(todayStr, 1).date;
}

function buildInitialState(now = new Date()) {
  const { dateStr: todayStr } = getVnNowParts(now);
  const upcomingDate = findNextWorkingDate(todayStr, 1);
  const pastDate = addDaysToDateStr(todayStr, -2).date;

  const birthSchema = getInteractiveSchema("01");
  const hkdSchema = getInteractiveSchema("38");
  const birthEform = getEformByStt("01");
  const hkdEform = getEformByStt("38");

  const sub1 = {
    id: "ef-mock-1",
    submissionCode: "EF-2612-0001",
    stt: "01",
    procedureId: birthEform.id,
    procedureCode: birthEform.code,
    procedureName: birthEform.name,
    fieldSlug: birthEform.fieldSlug,
    fieldLabel: birthEform.fieldLabel,
    counterCode: "Q1",
    formCode: birthSchema.formCode,
    formTitle: birthSchema.formTitle,
    legalBasis: birthSchema.legalBasis,
    values: { ...birthSchema.sampleValues },
    status: "ATTACHED",
    attachedAppointmentId: "apt-mock-1",
    createdAt: new Date(now.getTime() - 2 * 3600 * 1000).toISOString(),
  };

  const sub2 = {
    id: "ef-mock-2",
    submissionCode: "EF-2612-0002",
    stt: "38",
    procedureId: hkdEform.id,
    procedureCode: hkdEform.code,
    procedureName: hkdEform.name,
    fieldSlug: hkdEform.fieldSlug,
    fieldLabel: hkdEform.fieldLabel,
    counterCode: "Q2",
    formCode: hkdSchema.formCode,
    formTitle: hkdSchema.formTitle,
    legalBasis: hkdSchema.legalBasis,
    values: { ...hkdSchema.sampleValues },
    status: "DRAFT_READY",
    attachedAppointmentId: null,
    createdAt: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
  };

  const apt1 = {
    id: "apt-mock-1",
    lookupCode: "A26120701",
    displayNumber: "Q1-003",
    sequence: 3,
    status: "CONFIRMED",
    unifiedStatus: "BOOKED",
    unifiedStatusLabel: "Đã đặt lịch",
    serviceDate: upcomingDate,
    slot: "08:30",
    slotRange: formatSlotRange("08:30"),
    counter: { id: "counter-q1", code: "Q1", name: "Tư pháp – Hộ tịch & Chứng thực" },
    fieldId: "civil",
    fieldSlug: "civil",
    fieldLabel: "Hộ tịch",
    procedureId: birthEform.id,
    procedureName: birthEform.name,
    contactName: "Nguyễn Văn A [Mẫu]",
    contactPhone: "0912345678",
    eformSubmissionId: sub1.id,
    createdAt: sub1.createdAt,
  };

  const apt2 = {
    id: "apt-mock-2",
    lookupCode: "A26120502",
    displayNumber: "Q2-001",
    sequence: 1,
    status: "COMPLETED",
    unifiedStatus: "COMPLETED",
    unifiedStatusLabel: "Hoàn tất",
    serviceDate: pastDate,
    slot: "09:30",
    slotRange: formatSlotRange("09:30"),
    counter: { id: "counter-q2", code: "Q2", name: "Hộ kinh doanh – Môi trường" },
    fieldId: "business-household",
    fieldSlug: "business-household",
    fieldLabel: "Đăng ký hộ kinh doanh",
    procedureId: "proc-37",
    procedureName: "Đăng ký thay đổi nội dung đăng ký hộ kinh doanh",
    contactName: "Lê Minh T [Mẫu]",
    contactPhone: "0908765432",
    eformSubmissionId: null,
    createdAt: new Date(now.getTime() - 48 * 3600 * 1000).toISOString(),
  };

  return {
    nextApptSeq: { Q1: 4, Q2: 2, Q3: 1, Q4: 1 },
    nextSubmissionNum: 3,
    eformSubmissions: [sub1, sub2],
    appointments: [apt1, apt2],
    feedbacks: [],
  };
}

function readState() {
  if (memoryState) return memoryState;
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.appointments) && Array.isArray(parsed.eformSubmissions)) {
          memoryState = parsed;
          return memoryState;
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  memoryState = buildInitialState();
  writeState(memoryState);
  return memoryState;
}

function writeState(nextState) {
  memoryState = nextState;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    }
  } catch {
    // ignore storage errors
  }
}

export function resetMockQueueAndEforms() {
  const fresh = buildInitialState();
  writeState(fresh);
  return fresh;
}

function summarizeSubmission(sub) {
  if (!sub) return null;
  const eformMeta = getEformByStt(sub.stt);
  return {
    ...sub,
    files: eformMeta?.files || [],
    folderUrl: eformMeta?.folderUrl || "",
  };
}

function enrichAppointment(apt, state) {
  const sub = apt.eformSubmissionId
    ? state.eformSubmissions.find((s) => s.id === apt.eformSubmissionId) || null
    : null;
  const procMeta = apt.procedureId ? getEformByProcedureId(apt.procedureId) : null;
  const ticketStatus =
    apt.status === "COMPLETED"
      ? "COMPLETED"
      : apt.status === "CANCELLED"
      ? "CANCELLED"
      : "WAITING";
  return {
    ...apt,
    eformStt: procMeta?.stt || sub?.stt || null,
    supportsInteractiveEform: Boolean(procMeta?.supportsInteractive),
    ticket: {
      id: `tkt-${apt.id}`,
      displayNumber: apt.displayNumber,
      sequence: apt.sequence,
      status: ticketStatus,
      lookupCode: apt.lookupCode,
    },
    eformSubmission: summarizeSubmission(sub),
  };
}

function resolveFieldCounter(fieldIdOrSlug) {
  for (const c of COUNTER_DEFS) {
    if (c.fieldSlugs.includes(fieldIdOrSlug)) {
      return c;
    }
  }
  return null;
}

function getFieldLabelBySlug(slug) {
  const sample = EFORMS_LIST.find((e) => e.fieldSlug === slug);
  return sample?.fieldLabel || slug;
}

export function getMockQueueCatalog(now = new Date()) {
  const state = readState();
  const { dateStr: todayStr, weekday, minutesOfDay } = getVnNowParts(now);
  const windows =
    weekday === 0
      ? []
      : weekday === 6
      ? [{ startTime: "07:30", endTime: "11:30" }]
      : [
          { startTime: "07:30", endTime: "11:30" },
          { startTime: "13:30", endTime: "17:00" },
        ];
  const isOpenNow =
    windows.some((w) => {
      const [sh, sm] = w.startTime.split(":").map(Number);
      const [eh, em] = w.endTime.split(":").map(Number);
      return minutesOfDay >= sh * 60 + sm && minutesOfDay < eh * 60 + em;
    });

  const counters = COUNTER_DEFS.map((c, idx) => {
    const activeCount = state.appointments.filter(
      (a) => a.counter?.code === c.code && a.status === "CONFIRMED" && a.serviceDate >= todayStr,
    ).length;
    const fields = c.fieldSlugs.map((slug) => {
      const procs = EFORMS_LIST.filter((e) => e.fieldSlug === slug).map((e) => ({
        id: e.id,
        stt: e.stt,
        code: e.code,
        name: e.name,
        hasForm: e.hasForm,
        pdfCount: e.pdfCount,
        supportsInteractive: e.supportsInteractive,
        shortName: e.shortName,
        counterCode: e.counterCode,
        fieldSlug: e.fieldSlug,
        fieldLabel: e.fieldLabel,
        pdfFiles: e.pdfFiles,
        sampleValues: e.sampleValues,
      }));
      return {
        id: slug,
        slug,
        label: getFieldLabelBySlug(slug),
        procedures: procs,
      };
    });
    return {
      id: c.id,
      code: c.code,
      name: c.name,
      description: c.description,
      readiness: {
        ticket: { ready: true, missing: [] },
        appointment: { ready: true, missing: [] },
      },
      today: {
        date: todayStr,
        windows,
        isClosedToday: weekday === 0,
        closureNote: weekday === 0 ? "Chủ Nhật nghỉ theo lịch làm việc" : null,
        isOpenNow,
        waitingCount: activeCount + (idx === 0 ? 2 : 1),
        currentlyServing:
          weekday !== 0 ? [{ displayNumber: `${c.code}-001`, status: "SERVING" }] : [],
        remainingOnlineQuota: Math.max(0, 10 - activeCount),
      },
      bookingConfig: {
        slotMinutes: SLOT_MINUTES,
        bookingMaxDaysAhead: 7,
        bookingMinLeadMinutes: 0,
      },
      fields,
    };
  });

  return {
    serverTime: now.toISOString(),
    today: todayStr,
    counters,
  };
}

export function getMockQueueAvailability(fieldId, now = new Date()) {
  const counter = resolveFieldCounter(fieldId);
  if (!counter) {
    throw Object.assign(new Error("Lĩnh vực này chưa được phân công quầy phụ trách"), { status: 404 });
  }
  const state = readState();
  const { dateStr: todayStr, minutesOfDay } = getVnNowParts(now);

  const days = [];
  for (let i = 0; i < 8; i++) {
    const info = addDaysToDateStr(todayStr, i);
    const weekdaySlots = getSlotsForWeekday(info.weekday);
    if (weekdaySlots.length === 0) {
      days.push({
        date: info.date,
        weekday: info.weekday,
        closed: true,
        closureNote: "Chủ Nhật nghỉ theo lịch làm việc",
        slots: [],
      });
      continue;
    }

    const dayAppointments = state.appointments.filter(
      (a) =>
        a.counter?.code === counter.code &&
        a.serviceDate === info.date &&
        a.status !== "CANCELLED" &&
        a.status !== "RESCHEDULED",
    );
    const remainingDayQuota = Math.max(0, APPOINTMENT_QUOTA - dayAppointments.length);
    const slots = weekdaySlots.map((slot) => {
      const [sh, sm] = slot.split(":").map(Number);
      const slotMinutes = sh * 60 + sm;
      const past = i === 0 && slotMinutes <= minutesOfDay + 15;
      const usedInSlot = dayAppointments.filter((a) => a.slot === slot).length;
      const remaining = past ? 0 : Math.max(0, Math.min(SLOT_CAPACITY - usedInSlot, remainingDayQuota));
      return {
        slot,
        capacity: SLOT_CAPACITY,
        remaining,
        available: remaining > 0,
      };
    });

    days.push({
      date: info.date,
      weekday: info.weekday,
      closed: false,
      closureNote: null,
      remainingDayQuota: Math.min(remainingDayQuota, DAILY_CAPACITY - dayAppointments.length),
      slots,
    });
  }

  return {
    counter: { id: counter.id, code: counter.code, name: counter.name },
    field: { id: fieldId, slug: fieldId, label: getFieldLabelBySlug(fieldId) },
    slotMinutes: SLOT_MINUTES,
    days,
  };
}

export function getMockQueueMine() {
  const state = readState();
  const enriched = state.appointments.map((a) => enrichAppointment(a, state));
  return {
    upcomingAppointments: enriched.filter((a) => a.status === "CONFIRMED" || a.status === "CHECKED_IN"),
    historyAppointments: enriched.filter((a) => a.status !== "CONFIRMED" && a.status !== "CHECKED_IN"),
    appointments: enriched,
  };
}

export function lookupMockQueueCode(code) {
  const cleaned = String(code || "").trim().toUpperCase();
  const state = readState();
  const found = state.appointments.find(
    (a) => a.lookupCode.toUpperCase() === cleaned || (a.displayNumber || "").toUpperCase() === cleaned,
  );
  if (!found) {
    throw Object.assign(new Error(`Không tìm thấy lịch hẹn với mã "${cleaned}".`), { status: 404 });
  }
  return {
    kind: "APPOINTMENT",
    appointment: enrichAppointment(found, state),
  };
}

export function createMockAppointment(payload = {}) {
  const { fieldId, procedureId, date, slot, contactName, contactPhone, eformSubmissionId } = payload;
  const counter = resolveFieldCounter(fieldId);
  if (!counter) {
    throw Object.assign(new Error("Lĩnh vực đặt lịch không hợp lệ."), { status: 400 });
  }
  if (!date || !slot) {
    throw Object.assign(new Error("Vui lòng chọn ngày và khung giờ hợp lệ."), { status: 400 });
  }
  if (!contactName || String(contactName).trim().length < 2) {
    throw Object.assign(new Error("Vui lòng nhập họ và tên người đến làm thủ tục."), { status: 400 });
  }

  const state = readState();
  const proc = procedureId ? getEformByProcedureId(procedureId) : null;
  const sub = eformSubmissionId
    ? state.eformSubmissions.find((s) => s.id === eformSubmissionId) || null
    : null;

  const seq = state.nextApptSeq[counter.code] || 1;
  state.nextApptSeq[counter.code] = seq + 1;

  const displayNumber = `${counter.code}-${String(seq).padStart(3, "0")}`;
  const yymmdd = String(date).replaceAll("-", "").slice(2);
  const lookupCode = `A${yymmdd}${String(seq).padStart(2, "0")}`;

  const created = {
    id: `apt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    lookupCode,
    displayNumber,
    sequence: seq,
    status: "CONFIRMED",
    unifiedStatus: "BOOKED",
    unifiedStatusLabel: "Đã đặt lịch",
    serviceDate: date,
    slot,
    slotRange: formatSlotRange(slot),
    counter: { id: counter.id, code: counter.code, name: counter.name },
    fieldId,
    fieldSlug: fieldId,
    fieldLabel: getFieldLabelBySlug(fieldId),
    procedureId: proc?.id || sub?.procedureId || null,
    procedureName: proc?.name || sub?.procedureName || null,
    contactName: String(contactName).trim(),
    contactPhone: contactPhone ? String(contactPhone).trim() : "",
    eformSubmissionId: sub?.id || null,
    createdAt: new Date().toISOString(),
  };

  if (sub) {
    sub.status = "ATTACHED";
    sub.attachedAppointmentId = created.id;
  }

  state.appointments = [created, ...state.appointments];
  writeState(state);
  return enrichAppointment(created, state);
}

export function cancelMockAppointment(appointmentId) {
  const state = readState();
  const idx = state.appointments.findIndex((a) => a.id === appointmentId);
  if (idx === -1) {
    throw Object.assign(new Error("Không tìm thấy lịch hẹn cần hủy."), { status: 404 });
  }
  const apt = state.appointments[idx];
  apt.status = "CANCELLED";
  apt.unifiedStatus = "CANCELLED";
  apt.unifiedStatusLabel = "Đã hủy";
  if (apt.eformSubmissionId) {
    const sub = state.eformSubmissions.find((s) => s.id === apt.eformSubmissionId);
    if (sub && sub.attachedAppointmentId === apt.id) {
      sub.status = "DRAFT_READY";
      sub.attachedAppointmentId = null;
    }
  }
  writeState(state);
  return enrichAppointment(apt, state);
}

export function rescheduleMockAppointment(appointmentId, payload = {}) {
  const { date, slot } = payload;
  const state = readState();
  const apt = state.appointments.find((a) => a.id === appointmentId);
  if (!apt) {
    throw Object.assign(new Error("Không tìm thấy lịch hẹn cần đổi."), { status: 404 });
  }
  if (!date || !slot) {
    throw Object.assign(new Error("Vui lòng chọn ngày và khung giờ mới."), { status: 400 });
  }
  apt.serviceDate = date;
  apt.slot = slot;
  apt.slotRange = formatSlotRange(slot);
  apt.status = "CONFIRMED";
  apt.unifiedStatus = "BOOKED";
  apt.unifiedStatusLabel = "Đã đặt lịch";
  writeState(state);
  return enrichAppointment(apt, state);
}

export function attachEformToAppointment(appointmentId, eformSubmissionId) {
  const state = readState();
  const apt = state.appointments.find((a) => a.id === appointmentId);
  if (!apt) {
    throw Object.assign(new Error("Không tìm thấy lịch hẹn."), { status: 404 });
  }
  const sub = state.eformSubmissions.find((s) => s.id === eformSubmissionId);
  if (!sub) {
    throw Object.assign(new Error("Không tìm thấy phiếu eForm để đính kèm."), { status: 404 });
  }
  apt.eformSubmissionId = sub.id;
  if (!apt.procedureId && sub.procedureId) {
    apt.procedureId = sub.procedureId;
    apt.procedureName = sub.procedureName;
  }
  sub.status = "ATTACHED";
  sub.attachedAppointmentId = apt.id;
  writeState(state);
  return enrichAppointment(apt, state);
}

export function listMockEforms({ field = "all", search = "", interactiveOnly = false, page = 1, limit = 50 } = {}) {
  const q = String(search || "").trim().toLowerCase();
  const filtered = EFORMS_LIST.filter((item) => {
    if (field && field !== "all" && item.fieldSlug !== field) return false;
    if (interactiveOnly && !item.supportsInteractive) return false;
    if (q) {
      const hay = `${item.stt} ${item.code} ${item.name} ${item.fieldLabel} ${item.legalBasis}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 50));
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const start = (safePage - 1) * safeLimit;
  const paged = filtered.slice(start, start + safeLimit);
  return {
    summary: EFORM_DRIVE_SUMMARY,
    fields: EFORM_FIELDS,
    page: safePage,
    limit: safeLimit,
    total,
    totalPages,
    meta: { total, page: safePage, limit: safeLimit, totalPages },
    interactiveCount: EFORMS_LIST.filter((e) => e.supportsInteractive).length,
    data: paged,
  };
}

export function getMockEformDetail(sttOrCode) {
  const found = getEformByStt(sttOrCode) || getEformByCode(sttOrCode);
  if (!found) {
    throw Object.assign(new Error("Không tìm thấy biểu mẫu eForm yêu cầu."), { status: 404 });
  }
  return found;
}

export function listMockEformSubmissions({ procedureId, fieldSlug } = {}) {
  const state = readState();
  let list = state.eformSubmissions.map((sub) => {
    const apt = sub.attachedAppointmentId
      ? state.appointments.find((a) => a.id === sub.attachedAppointmentId) || null
      : null;
    return {
      ...summarizeSubmission(sub),
      appointment: apt
        ? {
            id: apt.id,
            lookupCode: apt.lookupCode,
            displayNumber: apt.displayNumber,
            serviceDate: apt.serviceDate,
            slotRange: apt.slotRange,
            status: apt.status,
          }
        : null,
    };
  });
  if (procedureId) {
    const norm = getEformByProcedureId(procedureId);
    list = list.filter((s) => s.procedureId === procedureId || (norm && s.stt === norm.stt));
  }
  if (fieldSlug && fieldSlug !== "all") {
    list = list.filter((s) => s.fieldSlug === fieldSlug);
  }
  return { data: list };
}

export function createMockEformSubmission(payload = {}) {
  const eform = getEformByStt(payload.stt) || getEformByProcedureId(payload.procedureId);
  if (!eform) {
    throw Object.assign(new Error("Không tìm thấy thủ tục tương ứng để lưu phiếu eForm."), { status: 404 });
  }
  const schema = getInteractiveSchema(eform.stt);
  if (!schema) {
    throw Object.assign(new Error("Biểu mẫu này hiện chỉ hỗ trợ xem/tải bản Word và PDF."), { status: 400 });
  }
  const { valid, errors } = validateEformValues(eform.stt, payload.values || {});
  if (!valid) {
    const firstMsg = Object.values(errors)[0] || "Vui lòng kiểm tra lại các thông tin bắt buộc.";
    throw Object.assign(new Error(firstMsg), { status: 400, errors });
  }

  const state = readState();
  const num = state.nextSubmissionNum || 1;
  state.nextSubmissionNum = num + 1;
  const submissionCode = `EF-2612-${String(num).padStart(4, "0")}`;

  const cleanValues = {};
  for (const field of schema.fields) {
    cleanValues[field.key] = String(payload.values?.[field.key] ?? "").trim();
  }

  const created = {
    id: `ef-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    submissionCode,
    stt: eform.stt,
    procedureId: eform.id,
    procedureCode: eform.code,
    procedureName: eform.name,
    fieldSlug: eform.fieldSlug,
    fieldLabel: eform.fieldLabel,
    counterCode: eform.counterCode,
    formCode: schema.formCode,
    formTitle: schema.formTitle,
    legalBasis: schema.legalBasis,
    values: cleanValues,
    status: "DRAFT_READY",
    attachedAppointmentId: null,
    createdAt: new Date().toISOString(),
  };

  state.eformSubmissions = [created, ...state.eformSubmissions];
  writeState(state);
  return summarizeSubmission(created);
}

export function recordMockFeedback(payload = {}) {
  const state = readState();
  const num = (state.feedbacks?.length || 0) + 1;
  const item = {
    code: `GY-2612-${String(num).padStart(4, "0")}`,
    isMockData: true,
    fullName: String(payload.fullName || "").trim(),
    createdAt: new Date().toISOString(),
  };
  state.feedbacks = [item, ...(state.feedbacks || [])];
  writeState(state);
  return item;
}
