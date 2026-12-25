const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createRequire } = require('node:module');

const backend = process.env.REVIEW_PROJECT ? path.join(process.env.REVIEW_PROJECT, 'backend') : path.resolve(__dirname, '..');
const req = createRequire(path.join(backend, 'package.json'));
req('ts-node').register({ project: path.join(backend, 'tsconfig.json') });
req('reflect-metadata');

const source = (file) => req(path.join(backend, 'src', file));
const { ContentService } = source('content/content.service.ts');
const { CreatePostDto } = source('content/dto/create-post.dto.ts');
const { createValidationPipe } = source('common/validation.pipe.ts');

function createMockPrisma(initialPost = null, options = {}) {
  let post = initialPost ? { version: 0, ...initialPost } : null;
  const audits = [];

  const db = {
    getPost: () => post,
    getAudits: () => audits,
    post: {
      create: async ({ data }) => {
        post = { id: 'post-new-1', version: 0, ...data };
        return post;
      },
      findUnique: async () => (post ? { ...post } : null),
      updateMany: async ({ where, data }) => {
        if (!post || where.id !== post.id || where.version !== post.version) {
          return { count: 0 };
        }
        const nextVersion = post.version + 1;
        const { version: _ignored, ...rest } = data;
        post = { ...post, ...rest, version: nextVersion };
        return { count: 1 };
      },
    },
    auditLog: {
      create: async ({ data }) => {
        if (options.failAudit) {
          throw new Error('Audit write failed');
        }
        audits.push(data);
        return data;
      },
    },
    $transaction: async (fn) => {
      const snapshotPost = post ? structuredClone(post) : null;
      const snapshotAuditsLen = audits.length;
      try {
        return await fn(db);
      } catch (err) {
        post = snapshotPost;
        audits.length = snapshotAuditsLen;
        throw err;
      }
    },
  };

  return db;
}

test('CreatePostDto validates YouTube URLs strictly for video posts', async () => {
  const pipe = createValidationPipe();
  const meta = { type: 'body', metatype: CreatePostDto };

  const valid = await pipe.transform(
    {
      type: 'VIDEO',
      title: 'Video hướng dẫn',
      content: 'Nội dung hướng dẫn',
      videoUrl: 'https://youtu.be/yXaZSsFPZRQ?si=abc123',
    },
    meta,
  );
  assert.equal(valid.videoUrl, 'https://youtu.be/yXaZSsFPZRQ?si=abc123');

  for (const badUrl of [
    'https://notyoutube.com/watch?v=yXaZSsFPZRQ',
    'https://www.youtube.com/@nghiathanh',
    'https://www.youtube.com/playlist?list=PL12345',
    'http://youtu.be/yXaZSsFPZRQ',
    '<iframe src="https://www.youtube.com/embed/yXaZSsFPZRQ"></iframe>',
  ]) {
    await assert.rejects(
      () =>
        pipe.transform(
          { type: 'VIDEO', title: 'Video', content: 'Nội dung', videoUrl: badUrl },
          meta,
        ),
      (e) => e.getStatus() === 400,
      `Expected 400 for invalid videoUrl: ${badUrl}`,
    );
  }
});

test('publishNowNew publishes immediately for SUPER_ADMIN, records audit, and enforces allowlist & role', async () => {
  const prisma = createMockPrisma();
  const service = new ContentService(prisma);

  await assert.rejects(
    () => service.publishNowNew({ type: 'NEWS', title: 'Tin', content: 'Nội dung' }, 'editor-1', 'EDITOR'),
    (e) => e.getStatus() === 403,
  );
  await assert.rejects(
    () => service.publishNowNew({ type: 'NEWS', title: 'Tin', content: 'Nội dung' }, 'rev-1', 'REVIEWER'),
    (e) => e.getStatus() === 403,
  );

  const prevAllowlist = process.env.DIRECT_PUBLISH_ADMIN_IDS;
  try {
    process.env.DIRECT_PUBLISH_ADMIN_IDS = 'admin-1, admin-2, admin-3';
    await assert.rejects(
      () => service.publishNowNew({ type: 'NEWS', title: 'Tin', content: 'Nội dung' }, 'admin-4', 'SUPER_ADMIN'),
      (e) => e.getStatus() === 403,
    );

    const created = await service.publishNowNew(
      {
        type: 'VIDEO',
        title: 'Hướng dẫn thanh toán',
        content: 'Bước 1: Mở ứng dụng',
        videoUrl: 'https://www.youtube.com/watch?v=yXaZSsFPZRQ&feature=shared',
        tags: ['huong-dan'],
      },
      'admin-2',
      'SUPER_ADMIN',
    );

    assert.equal(created.status, 'PUBLISHED');
    assert.equal(created.authorId, 'admin-2');
    assert.equal(created.reviewerId, null);
    assert.ok(created.publishedAt instanceof Date);
    assert.equal(created.videoUrl, 'https://youtu.be/yXaZSsFPZRQ');
    assert.equal(prisma.getAudits().length, 1);
    assert.equal(prisma.getAudits()[0].action, 'POST_PUBLISH_DIRECT');
    assert.equal(prisma.getAudits()[0].adminId, 'admin-2');
  } finally {
    if (prevAllowlist === undefined) delete process.env.DIRECT_PUBLISH_ADMIN_IDS;
    else process.env.DIRECT_PUBLISH_ADMIN_IDS = prevAllowlist;
  }
});

test('publishNowExisting updates live post in-place, preserves authorId/publishedAt, clears revision, and guards version/ARCHIVED/rollback', async () => {
  const firstPublishedAt = new Date('2026-10-01T08:00:00Z');
  const prisma = createMockPrisma({
    id: 'p1',
    type: 'NEWS',
    status: 'PUBLISHED',
    title: 'Tiêu đề cũ',
    summary: 'Tóm tắt cũ',
    content: 'Nội dung cũ',
    thumbnail: null,
    videoUrl: null,
    tags: ['cu'],
    isHighlighted: false,
    authorId: 'original-author',
    reviewerId: 'old-reviewer',
    publishedAt: firstPublishedAt,
    revision: { title: 'Bản nháp sửa', content: 'Nội dung nháp' },
    revisionStatus: 'DRAFT',
    revisionAuthorId: 'admin-1',
    rejectionNote: 'Ghi chú cũ',
    version: 3,
  });
  const service = new ContentService(prisma);

  // Version cũ phải trả 409
  await assert.rejects(
    () => service.publishNowExisting('p1', { version: 2, title: 'Đè cũ' }, 'admin-2', 'SUPER_ADMIN'),
    (e) => e.getStatus() === 409,
  );
  assert.equal(prisma.getPost().title, 'Tiêu đề cũ');

  // Cập nhật trực tiếp thành công
  const updated = await service.publishNowExisting(
    'p1',
    { version: 3, title: 'Tiêu đề mới', content: 'Nội dung mới' },
    'admin-2',
    'SUPER_ADMIN',
  );
  assert.equal(updated.status, 'PUBLISHED');
  assert.equal(updated.authorId, 'original-author');
  assert.equal(updated.publishedAt.getTime(), firstPublishedAt.getTime());
  assert.equal(updated.reviewerId, null);
  assert.equal(updated.revisionStatus, null);
  assert.equal(updated.revisionAuthorId, null);
  assert.equal(updated.rejectionNote, null);
  assert.equal(updated.version, 4);
  assert.equal(prisma.getAudits()[0].action, 'POST_UPDATE_LIVE');

  // Bài ARCHIVED bị chặn đăng trực tiếp
  const archivedPrisma = createMockPrisma({
    id: 'p-arch',
    type: 'NEWS',
    status: 'ARCHIVED',
    title: 'Đã gỡ',
    content: 'Nội dung',
    authorId: 'a1',
    version: 1,
  });
  await assert.rejects(
    () => new ContentService(archivedPrisma).publishNowExisting('p-arch', { version: 1, title: 'Đăng lại' }, 'admin-1', 'SUPER_ADMIN'),
    (e) => e.getStatus() === 400,
  );

  // Lỗi ghi nhật ký phải rollback, giữ nguyên bài đang công khai
  const failingPrisma = createMockPrisma(
    {
      id: 'p-fail',
      type: 'NEWS',
      status: 'PUBLISHED',
      title: 'Bản đang chạy',
      content: 'Nội dung ổn định',
      authorId: 'a1',
      publishedAt: firstPublishedAt,
      version: 1,
    },
    { failAudit: true },
  );
  await assert.rejects(
    () => new ContentService(failingPrisma).publishNowExisting('p-fail', { version: 1, title: 'Bản lỗi' }, 'admin-1', 'SUPER_ADMIN'),
  );
  assert.equal(failingPrisma.getPost().title, 'Bản đang chạy');
  assert.equal(failingPrisma.getPost().version, 1);
});

test('returnPendingToDraft converts legacy PENDING post or pending revision back to DRAFT with version check', async () => {
  const pendingPrisma = createMockPrisma({
    id: 'p-pend',
    type: 'GUIDE',
    status: 'PENDING',
    title: 'Bài chờ duyệt cũ',
    content: 'Nội dung',
    authorId: 'editor-1',
    version: 2,
  });
  const service = new ContentService(pendingPrisma);

  await assert.rejects(
    () => service.returnPendingToDraft('p-pend', 'admin-1', 'SUPER_ADMIN', 1),
    (e) => e.getStatus() === 409,
  );

  const drafted = await service.returnPendingToDraft('p-pend', 'admin-1', 'SUPER_ADMIN', 2);
  assert.equal(drafted.status, 'DRAFT');
  assert.equal(drafted.version, 3);

  const pendingRevPrisma = createMockPrisma({
    id: 'p-pub-rev',
    type: 'NEWS',
    status: 'PUBLISHED',
    title: 'Bản công khai',
    content: 'Nội dung công khai',
    revision: { title: 'Bản sửa chờ duyệt', content: 'Nội dung mới' },
    revisionStatus: 'PENDING',
    authorId: 'editor-1',
    version: 5,
  });
  const revDrafted = await new ContentService(pendingRevPrisma).returnPendingToDraft('p-pub-rev', 'admin-1', 'SUPER_ADMIN', 5);
  assert.equal(revDrafted.status, 'PUBLISHED');
  assert.equal(revDrafted.revisionStatus, 'DRAFT');
  assert.equal(revDrafted.version, 6);
});
