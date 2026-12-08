const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const project = process.env.REVIEW_PROJECT || path.resolve(__dirname, '..');

function loadEsm(relPath) {
  return import(pathToFileURL(path.join(project, relPath)).href);
}

function collectFiles(dir, exts = ['.js', '.jsx']) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

test('Catalog contains all 41 TT02 procedures and 184 verified Drive files', async () => {
  const { EFORMS_41, EFORM_FIELDS, EFORM_DRIVE_SUMMARY, INTERACTIVE_EFORM_SCHEMAS, validateEformValues } =
    await loadEsm('src/mocks/eforms.js');

  assert.equal(EFORMS_41.length, 41);
  assert.equal(EFORM_FIELDS.length, 7);
  assert.match(EFORM_DRIVE_SUMMARY.rootFolderUrl, /^https:\/\/drive\.google\.com\//);
  assert.match(EFORM_DRIVE_SUMMARY.excelUrl, /^https:\/\/drive\.google\.com\//);
  assert.match(EFORM_DRIVE_SUMMARY.wordUrl, /^https:\/\/drive\.google\.com\//);

  let withForm = 0;
  let withoutForm = 0;
  let totalFiles = 0;
  for (const item of EFORMS_41) {
    assert.ok(item.folderUrl.startsWith('https://drive.google.com/'));
    if (item.hasForm) withForm += 1;
    else withoutForm += 1;
    for (const f of item.files) {
      totalFiles += 1;
      assert.ok(f.fileUrl.startsWith('https://drive.google.com/'));
      assert.ok(f.previewUrl.startsWith('https://drive.google.com/'));
    }
  }
  assert.equal(withForm, 39);
  assert.equal(withoutForm, 2);
  assert.equal(totalFiles, 184);

  // 6 biểu mẫu điền trực tuyến phủ đủ 4 quầy Q1–Q4
  const interactiveStts = Object.keys(INTERACTIVE_EFORM_SCHEMAS);
  assert.deepEqual(interactiveStts.sort(), ['01', '02', '12', '23', '34', '38']);
  const countersCovered = new Set(
    interactiveStts.map((stt) => EFORMS_41.find((e) => e.stt === stt).counterCode),
  );
  assert.deepEqual([...countersCovered].sort(), ['Q1', 'Q2', 'Q3', 'Q4']);

  for (const stt of interactiveStts) {
    const res = validateEformValues(stt, INTERACTIVE_EFORM_SCHEMAS[stt].sampleValues);
    assert.equal(res.valid, true, `Sample values for STT ${stt} should pass validation`);
  }
});

test('Production eForm schemas contain no mock sampleValues and have correct Vietnamese spelling', async () => {
  const { INTERACTIVE_EFORM_SCHEMAS } = await loadEsm('src/features/eforms/schemas.js');
  for (const [stt, schema] of Object.entries(INTERACTIVE_EFORM_SCHEMAS)) {
    assert.equal('sampleValues' in schema, false, `Schema ${stt} must not embed mock sampleValues`);
  }
  assert.equal(
    INTERACTIVE_EFORM_SCHEMAS['12'].formTitle,
    'TỜ KHAI CẤP GIẤY XÁC NHẬN TÌNH TRẠNG HÔN NHÂN',
  );
});

test('Mock API serves all Mini App endpoints and integrates eForm with appointment booking', async () => {
  const { createMockApiHandler, resetAllMockData } = await loadEsm('src/mocks/mock-api.js');
  const { INTERACTIVE_EFORM_SCHEMAS } = await loadEsm('src/mocks/eforms.js');

  resetAllMockData();
  const handler = createMockApiHandler({ delayMs: 0 });

  // 1. Center, posts, procedures, notices, faqs
  const center = await handler('GET', '/center');
  assert.ok(center.fullName.includes('[DỮ LIỆU MẪU]'));

  const posts = await handler('GET', '/posts?limit=3');
  assert.equal(posts.data.length, 3);
  const postDetail = await handler('GET', `/posts/${posts.data[0].id}`);
  assert.equal(postDetail.id, posts.data[0].id);

  const fields = await handler('GET', '/procedures/fields');
  assert.equal(fields.length, 7);
  const procs = await handler('GET', '/procedures?limit=50');
  assert.equal(procs.data.length, 41);
  const proc1 = await handler('GET', '/procedures/proc-01');
  assert.equal(proc1.eform.stt, '01');
  assert.equal(proc1.eform.supportsInteractive, true);
  assert.ok(proc1.deadline.includes('[DỮ LIỆU MẪU]'));
  assert.ok(proc1.fee.includes('[DỮ LIỆU MẪU]'));

  const noticeMeta = await handler('GET', '/notices/filters/metadata');
  assert.ok(noticeMeta.fields.length > 0);
  const notices = await handler('GET', '/notices?limit=20');
  assert.ok(notices.data.length >= 4);
  const notice1 = await handler('GET', `/notices/${notices.data[0].id}`);
  assert.ok(Array.isArray(notice1.procedureLinks));

  const faqs = await handler('GET', '/faqs');
  assert.ok(faqs.length >= 5);

  // 2. Kho eForm trả về fields + summary và hỗ trợ điền phiếu mới (STT 38 - Hộ kinh doanh - Quầy Q2)
  const eformsInteractive = await handler('GET', '/eforms?interactiveOnly=true');
  assert.equal(eformsInteractive.data.length, 6);
  assert.equal(eformsInteractive.fields.length, 7);
  assert.equal(eformsInteractive.summary.totalProcedures, 41);

  const createdSub = await handler('POST', '/eforms/submissions', {
    body: JSON.stringify({
      stt: '38',
      procedureId: 'proc-38',
      values: INTERACTIVE_EFORM_SCHEMAS['38'].sampleValues,
    }),
  });
  assert.match(createdSub.submissionCode, /^EF-2612-/);
  assert.equal(createdSub.status, 'DRAFT_READY');

  // 3. Đặt lịch đính kèm phiếu eForm vừa lưu
  const catalog = await handler('GET', '/queue/catalog');
  assert.equal(catalog.counters.length, 4);
  const q2Proc38 = catalog.counters
    .flatMap((c) => c.fields)
    .flatMap((f) => f.procedures)
    .find((p) => p.id === 'proc-38');
  assert.equal(q2Proc38.supportsInteractive, true);
  assert.equal(q2Proc38.stt, '38');

  const avail = await handler('GET', '/queue/availability?fieldId=business-household');
  const openDay = avail.days.find((d) => !d.closed && d.slots.some((s) => s.available));
  assert.ok(openDay, 'Expected at least one available day');
  const openSlot = openDay.slots.find((s) => s.available);

  const booked = await handler('POST', '/queue/appointments', {
    body: JSON.stringify({
      fieldId: 'business-household',
      procedureId: 'proc-38',
      date: openDay.date,
      slot: openSlot.slot,
      contactName: 'Võ Thị H [Mẫu]',
      contactPhone: '0933445566',
      eformSubmissionId: createdSub.id,
    }),
  });
  assert.match(booked.displayNumber, /^Q2-/);
  assert.equal(booked.eformSubmission.id, createdSub.id);
  assert.equal(booked.eformSubmission.status, 'ATTACHED');
  assert.equal(booked.supportsInteractiveEform, true);
  assert.equal(booked.eformStt, '38');

  // 4. Tra cứu & My appointments & Đổi lịch & Hủy lịch
  const lookup = await handler('GET', `/queue/lookup/${booked.lookupCode}`);
  assert.equal(lookup.appointment.eformSubmission.submissionCode, createdSub.submissionCode);

  const nextSlot = openDay.slots.find((s) => s.available && s.slot !== openSlot.slot) || openSlot;
  const rescheduled = await handler('POST', `/queue/appointments/${booked.id}/reschedule`, {
    body: JSON.stringify({ date: openDay.date, slot: nextSlot.slot }),
  });
  assert.equal(rescheduled.slot, nextSlot.slot);

  const cancelled = await handler('POST', `/queue/appointments/${booked.id}/cancel`, {
    body: JSON.stringify({ reason: 'Test' }),
  });
  assert.equal(cancelled.status, 'CANCELLED');

  // 5. Góp ý ở chế độ mock phải có cờ isMockData để giao diện hiển thị biên nhận thử nghiệm
  const fb = await handler('POST', '/feedback', {
    body: JSON.stringify({ fullName: 'Nguyễn Văn Test', phone: '0912345678', content: 'Thử nghiệm mock feedback' }),
  });
  assert.match(fb.code, /^GY-2612-/);
  assert.equal(fb.isMockData, true);

  // 5b. Phân trang GET /eforms khớp hợp đồng API
  const eformsPage1 = await handler('GET', '/eforms?page=1&limit=20');
  assert.equal(eformsPage1.data.length, 20);
  assert.equal(eformsPage1.total, 41);
  assert.equal(eformsPage1.totalPages, 3);
  const eformsPage3 = await handler('GET', '/eforms?page=3&limit=20');
  assert.equal(eformsPage3.data.length, 1);
  assert.equal(eformsPage3.page, 3);

  // 6. Reset về mặc định
  const resetState = resetAllMockData();
  assert.equal(resetState.appointments.length, 2);
  assert.equal(resetState.eformSubmissions.length, 2);
});

test('parseBuildArea and validateEformValues enforce formats, dates, conditional rules and area parsing', async () => {
  const { parseBuildArea } = await loadEsm('src/features/eforms/value-parsers.js');
  const { validateEformValues } = await loadEsm('src/features/eforms/validation.js');
  const { MOCK_EFORM_SAMPLES } = await loadEsm('src/mocks/eforms.js');

  assert.deepEqual(parseBuildArea('90 m² / Tổng sàn 160 m²'), { floor1: '90', totalFloor: '160' });
  assert.deepEqual(parseBuildArea('Tầng 1: 85 m² / Tổng diện tích sàn: 150 m²'), { floor1: '85', totalFloor: '150' });
  assert.deepEqual(parseBuildArea('Tầng 1: 90m2, tổng sàn 160m2'), { floor1: '90', totalFloor: '160' });
  assert.deepEqual(parseBuildArea('85,5 / 171,2'), { floor1: '85,5', totalFloor: '171,2' });

  const fixedToday = new Date(2026, 11, 8);

  // CCCD, SĐT, ngày sinh không hợp lệ phải bị chặn
  const badBirth = validateEformValues(
    '01',
    {
      ...MOCK_EFORM_SAMPLES['01'],
      requesterId: 'abc',
      requesterPhone: 'abc',
      childDob: '31/02/2026',
    },
    { today: fixedToday },
  );
  assert.equal(badBirth.valid, false);
  assert.ok(badBirth.errors.requesterId);
  assert.ok(badBirth.errors.requesterPhone);
  assert.ok(badBirth.errors.childDob);

  // Ngày sinh trong tương lai bị chặn, +84 và năm nhuận hợp lệ
  const futureDob = validateEformValues(
    '01',
    {
      ...MOCK_EFORM_SAMPLES['01'],
      requesterPhone: '+84912345678',
      childDob: '25/12/2026',
    },
    { today: fixedToday },
  );
  assert.equal(futureDob.valid, false);
  assert.equal(futureDob.errors.requesterPhone, undefined);
  assert.ok(futureDob.errors.childDob);

  const leapDob = validateEformValues(
    '01',
    { ...MOCK_EFORM_SAMPLES['01'], childDob: '29/02/2024' },
    { today: fixedToday },
  );
  assert.equal(leapDob.valid, true);

  // Điều kiện liên trường STT 23: chọn chuyển khoản -> bắt buộc có bankInfo
  const missingBank = validateEformValues(
    '23',
    {
      ...MOCK_EFORM_SAMPLES['23'],
      paymentMethod: 'Qua tài khoản ngân hàng',
      bankInfo: '',
    },
    { today: fixedToday },
  );
  assert.equal(missingBank.valid, false);
  assert.ok(missingBank.errors.bankInfo);

  const cashNoBank = validateEformValues(
    '23',
    {
      ...MOCK_EFORM_SAMPLES['23'],
      paymentMethod: 'Nhận trực tiếp bằng tiền mặt',
      bankInfo: '',
    },
    { today: fixedToday },
  );
  assert.equal(cashNoBank.valid, true);

  // STT 34: placeholder diện tích hợp lệ; thiếu tổng sàn bị chặn
  const validArea = validateEformValues(
    '34',
    { ...MOCK_EFORM_SAMPLES['34'], buildArea: '90 m² / Tổng sàn 160 m²' },
    { today: fixedToday },
  );
  assert.equal(validArea.valid, true);

  const singleArea = validateEformValues(
    '34',
    { ...MOCK_EFORM_SAMPLES['34'], buildArea: '90 m²' },
    { today: fixedToday },
  );
  assert.equal(singleArea.valid, false);
  assert.ok(singleArea.errors.buildArea);

  // STT 38: số lao động phải là số nguyên không âm
  const badEmp = validateEformValues(
    '38',
    { ...MOCK_EFORM_SAMPLES['38'], employeesCount: '-3' },
    { today: fixedToday },
  );
  assert.equal(badEmp.valid, false);
  assert.ok(badEmp.errors.employeesCount);

  // allowIncomplete cho phép bỏ trống nhưng vẫn chặn định dạng sai
  const partialBad = validateEformValues(
    '01',
    { requesterId: '123' },
    { allowIncomplete: true, today: fixedToday },
  );
  assert.equal(partialBad.valid, false);
  assert.ok(partialBad.errors.requesterId);
  assert.equal(partialBad.errors.requesterName, undefined);
});

test('Booking context consumes URL params once and rejects ATTACHED or mismatched submissions', async () => {
  const { consumeBookingContext, resolveBookingContext } = await loadEsm('src/features/eforms/helpers.js');

  const fields = [
    {
      id: 'civil',
      slug: 'civil',
      procedures: [{ id: 'proc-01' }, { id: 'proc-02' }],
    },
  ];
  const submissions = [
    { id: 'ef-attached', fieldSlug: 'civil', procedureId: 'proc-01', status: 'ATTACHED' },
    { id: 'ef-draft', fieldSlug: 'civil', procedureId: 'proc-01', status: 'DRAFT_READY' },
  ];

  // Phiếu đã ATTACHED không được gắn lại vào lịch mới
  const attachedRes = resolveBookingContext(
    new URLSearchParams('tab=book&field=civil&procedure=proc-01&eformSubmissionId=ef-attached&step=2'),
    fields,
    submissions,
  );
  assert.equal(attachedRes.submission, null);
  assert.ok(attachedRes.error.length > 0);

  // Phiếu DRAFT_READY nhưng sai thủ tục bị từ chối
  const mismatchRes = resolveBookingContext(
    new URLSearchParams('tab=book&field=civil&procedure=proc-02&eformSubmissionId=ef-draft'),
    fields,
    submissions,
  );
  assert.equal(mismatchRes.submission, null);
  assert.ok(mismatchRes.error.length > 0);

  // Phiếu DRAFT_READY khớp thủ tục được nhận và consumeBookingContext xóa sạch tham số ngữ cảnh
  const validParams = new URLSearchParams('tab=book&field=civil&procedure=proc-01&eformSubmissionId=ef-draft&step=2');
  const okRes = resolveBookingContext(validParams, fields, submissions);
  assert.equal(okRes.submission.id, 'ef-draft');
  assert.equal(okRes.error, '');

  const consumed = consumeBookingContext(validParams);
  assert.equal(consumed.get('tab'), 'book');
  assert.equal(consumed.has('field'), false);
  assert.equal(consumed.has('procedure'), false);
  assert.equal(consumed.has('eformSubmissionId'), false);
  assert.equal(consumed.has('step'), false);

  // Tương thích Backend thật (UUID fieldId & regex SĐT viết liền của CreateAppointmentDto)
  const { normalizeBookingPhone, resolveFieldForSubmission } = await loadEsm('src/features/eforms/helpers.js');
  const uuidFields = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'civil',
      procedures: [{ id: '22222222-2222-4222-8222-222222222222' }],
    },
    {
      id: '33333333-3333-4333-8333-333333333333',
      slug: 'sports',
      procedures: [{ id: '44444444-4444-4444-8444-444444444444' }],
    },
  ];
  const bySlug = resolveFieldForSubmission(uuidFields, {
    fieldSlug: 'civil',
    procedureId: '22222222-2222-4222-8222-222222222222',
  });
  assert.equal(bySlug.field.id, '11111111-1111-4111-8111-111111111111');
  assert.equal(bySlug.procedure.id, '22222222-2222-4222-8222-222222222222');

  // Fallback theo procedureId khi slug khác tên (VD: education-sports vs sports)
  const byProc = resolveFieldForSubmission(uuidFields, {
    fieldSlug: 'education-sports',
    procedureId: '44444444-4444-4444-8444-444444444444',
  });
  assert.equal(byProc.field.id, '33333333-3333-4333-8333-333333333333');

  const backendPhoneRegex = /^(\+84|84|0)\d{8,10}$/;
  assert.equal(normalizeBookingPhone('0912 345 678'), '0912345678');
  assert.equal(normalizeBookingPhone('+84 912-345.678'), '+84912345678');
  assert.match(normalizeBookingPhone('0912 345 678'), backendPhoneRegex);
  assert.match(normalizeBookingPhone('+84 (912) 345-678'), backendPhoneRegex);
});

test('PDF asset loader evicts failed promises from cache and recovers when network returns', async () => {
  const { generateFilledEformPdfBytes } = await loadEsm('src/services/pdf/eform-pdf.js');
  const { EFORMS_LIST, INTERACTIVE_EFORM_SCHEMAS } = await loadEsm('src/mocks/eforms.js');

  const regularBuf = fs.readFileSync(path.join(project, 'src/assets/fonts/tinos-regular-vi.ttf'));
  const boldBuf = fs.readFileSync(path.join(project, 'src/assets/fonts/tinos-bold-vi.ttf'));
  const tpl01Buf = fs.readFileSync(path.join(project, 'src/assets/pdf-templates/tpl-01.pdf'));

  const schema = INTERACTIVE_EFORM_SCHEMAS['01'];
  const eform = EFORMS_LIST.find((e) => e.stt === '01');
  const submission = {
    submissionCode: 'EF-RETRY-01',
    stt: '01',
    procedureId: eform.id,
    formTitle: schema.formTitle,
    values: schema.sampleValues,
  };

  const originalFetch = globalThis.fetch;
  let shouldFail = true;
  let fetchCount = 0;

  globalThis.fetch = async (url) => {
    fetchCount += 1;
    if (shouldFail) {
      throw new TypeError('Simulated offline failure');
    }
    const href = String(url);
    let data = tpl01Buf;
    if (href.includes('tinos-regular')) data = regularBuf;
    else if (href.includes('tinos-bold')) data = boldBuf;
    return {
      ok: true,
      async arrayBuffer() {
        return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
      },
    };
  };

  try {
    await assert.rejects(() => generateFilledEformPdfBytes(submission), /Simulated offline failure/);
    const countAfterFail = fetchCount;
    shouldFail = false;
    const recoveredBytes = await generateFilledEformPdfBytes(submission, { isMockData: true });
    assert.ok(fetchCount > countAfterFail, 'Expected fresh fetch attempts after prior failure');
    assert.equal(Buffer.from(recoveredBytes.slice(0, 5)).toString('ascii'), '%PDF-');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('PDF generator overlays official government PDF templates cleanly and watermarks mock outputs', async () => {
  const { generateFilledEformPdfBytes } = await loadEsm('src/services/pdf/eform-pdf.js');
  const { EFORMS_LIST, INTERACTIVE_EFORM_SCHEMAS } = await loadEsm('src/mocks/eforms.js');
  const { PDFDocument } = await import('pdf-lib');

  const regularFontBytes = fs.readFileSync(path.join(project, 'src/assets/fonts/tinos-regular-vi.ttf'));
  const boldFontBytes = fs.readFileSync(path.join(project, 'src/assets/fonts/tinos-bold-vi.ttf'));
  const expectedPages = { '01': 2, '02': 2, '12': 2, '23': 6, '34': 4, '38': 5 };

  for (const stt of Object.keys(INTERACTIVE_EFORM_SCHEMAS)) {
    const schema = INTERACTIVE_EFORM_SCHEMAS[stt];
    const eform = EFORMS_LIST.find((e) => e.stt === stt);
    const templateBytes = fs.readFileSync(path.join(project, `src/assets/pdf-templates/tpl-${stt}.pdf`));
    const bytes = await generateFilledEformPdfBytes(
      {
        submissionCode: `EF-TEST-${stt}`,
        stt,
        procedureId: eform.id,
        procedureCode: eform.code,
        procedureName: eform.name,
        counterCode: eform.counterCode,
        formTitle: schema.formTitle,
        legalBasis: schema.legalBasis,
        values: schema.sampleValues,
      },
      { regularFontBytes, boldFontBytes, templateBytes, isMockData: true },
    );
    const header = Buffer.from(bytes.slice(0, 5)).toString('ascii');
    assert.equal(header, '%PDF-', `STT ${stt} should output a valid PDF header`);
    assert.ok(bytes.length > templateBytes.length, `STT ${stt} overlaid PDF should exceed blank template (${bytes.length} <= ${templateBytes.length})`);

    const loaded = await PDFDocument.load(bytes);
    assert.equal(loaded.getPageCount(), expectedPages[stt], `STT ${stt} page count mismatch`);
  }
});

test('Production code never statically imports from src/mocks and feature flags default to disabled', async () => {
  const checkedDirs = ['src/pages', 'src/components', 'src/features', 'src/services'];
  for (const relDir of checkedDirs) {
    for (const file of collectFiles(path.join(project, relDir))) {
      const src = fs.readFileSync(file, 'utf8');
      assert.equal(
        /from\s+["'][^"']*mocks\//.test(src),
        false,
        `${path.relative(project, file)} must not import from src/mocks/`,
      );
    }
  }

  // src/app.js phải chỉ nạp mock bằng dynamic import khi DEV && VITE_USE_MOCK === "true"
  const appJs = fs.readFileSync(path.join(project, 'src/app.js'), 'utf8');
  assert.equal(/^\s*import\s+.*from\s+["']\.\/mocks\//m.test(appJs), false, 'src/app.js must not statically import src/mocks/');
  assert.match(appJs, /import\.meta\.env\.DEV\s*&&\s*import\.meta\.env\.VITE_USE_MOCK\s*===\s*["']true["']/);

  // .env.example mặc định tắt mock, queue và eForm
  const envExample = fs.readFileSync(path.join(project, '.env.example'), 'utf8');
  assert.match(envExample, /^VITE_USE_MOCK=false$/m);
  assert.match(envExample, /^VITE_ENABLE_QUEUE=false$/m);
  assert.match(envExample, /^VITE_ENABLE_EFORM=false$/m);

  // Cờ tính năng & isMockModeEnabled
  const { isMockModeEnabled } = await loadEsm('src/mocks/mock-api.js');
  assert.equal(isMockModeEnabled({ DEV: false, VITE_USE_MOCK: 'true' }), false);
  assert.equal(isMockModeEnabled({ DEV: true, VITE_USE_MOCK: 'false' }), false);
  assert.equal(isMockModeEnabled({ DEV: true }), false);
  assert.equal(isMockModeEnabled({ DEV: true, VITE_USE_MOCK: 'true' }), true);

  const { isQueueEnabled, isEformEnabled } = await loadEsm('src/features/flags.js');
  assert.equal(isQueueEnabled({ VITE_ENABLE_QUEUE: 'false' }), false);
  assert.equal(isQueueEnabled({}), false);
  assert.equal(isQueueEnabled({ VITE_ENABLE_QUEUE: 'true' }), true);
  assert.equal(isEformEnabled({ VITE_ENABLE_EFORM: 'false' }), false);
  assert.equal(isEformEnabled({}), false);
  assert.equal(isEformEnabled({ VITE_ENABLE_EFORM: 'true' }), true);
});

test('Citizen UI pages expose PDF-only eForms without .docx/Word clutter', () => {
  const uiFiles = [
    'src/pages/eforms.jsx',
    'src/pages/eform-detail.jsx',
    'src/features/eforms/components/eform-preview-modal.jsx',
    'src/features/eforms/components/eform-quick-fill-modal.jsx',
    'src/features/eforms/components/queue-eform-section.jsx',
    'src/pages/procedures.jsx',
    'src/pages/procedure-detail.jsx',
    'src/pages/queue.jsx',
  ];
  for (const rel of uiFiles) {
    const src = fs.readFileSync(path.join(project, rel), 'utf8');
    assert.equal(/\.docx|Tải Word|Word\/PDF|Word Link/i.test(src), false, `${rel} still contains Word/.docx reference`);
  }
});

test('Mock eForm & queue data enforces anonymized CCCDs and 2-tier locality rules', () => {
  const eformsJs = fs.readFileSync(path.join(project, 'src/mocks/eforms.js'), 'utf8');
  const schemasJs = fs.readFileSync(path.join(project, 'src/features/eforms/schemas.js'), 'utf8');
  const queueJs = fs.readFileSync(path.join(project, 'src/mocks/queue.js'), 'utf8');
  assert.equal(/\b077\d{3}(?!000000)\d{6}\b/.test(eformsJs), false, 'Found non-zeroed CCCD in eforms.js');
  assert.equal(/\b077\d{3}(?!000000)\d{6}\b/.test(schemasJs), false, 'Found non-zeroed CCCD in schemas.js');
  assert.equal(/\b077\d{3}(?!000000)\d{6}\b/.test(queueJs), false, 'Found non-zeroed CCCD in queue.js');
  assert.equal(/châu đức|huyện/i.test(eformsJs), false, 'Found 3-tier locality term in eforms.js');
  assert.equal(/châu đức|huyện/i.test(schemasJs), false, 'Found 3-tier locality term in schemas.js');
});

test('every rendered ZaUI icon in src/pages, src/components and src/features exists in zmp-ui', () => {
  const definitions = fs.readFileSync(
    path.join(project, 'node_modules/zmp-ui/esm/components/icon/icons.js'),
    'utf8',
  );
  const icons = new Set([...definitions.matchAll(/(zi_\w+):/g)].map((m) => m[1].replaceAll('_', '-')));
  for (const dir of ['src/pages', 'src/components', 'src/features']) {
    for (const file of collectFiles(path.join(project, dir), ['.jsx'])) {
      const source = fs.readFileSync(file, 'utf8');
      for (const [, icon] of source.matchAll(/["'](zi-[\w-]+)["']/g)) {
        assert.ok(icons.has(icon), `${path.relative(project, file)}: unknown icon ${icon}`);
      }
    }
  }
});
