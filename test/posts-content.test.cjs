const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const project = process.env.REVIEW_PROJECT || path.resolve(__dirname, '..');

async function loadEsm(relativePath) {
  const source = fs.readFileSync(path.join(project, relativePath), 'utf8');
  const context = vm.createContext({ URL });
  const mod = new vm.SourceTextModule(source, { context });
  await mod.link(() => { throw new Error('Unexpected import'); });
  await mod.evaluate();
  return mod.namespace;
}

const VALID_YOUTUBE_CASES = [
  'https://youtu.be/yXaZSsFPZRQ',
  'https://youtu.be/yXaZSsFPZRQ?si=shareToken123&t=45',
  'https://www.youtube.com/watch?v=yXaZSsFPZRQ&feature=shared',
  'https://m.youtube.com/watch?v=yXaZSsFPZRQ&list=PL12345',
  'https://youtube.com/shorts/yXaZSsFPZRQ?feature=share',
  'https://www.youtube.com/embed/yXaZSsFPZRQ',
  'https://www.youtube-nocookie.com/embed/yXaZSsFPZRQ',
];

const INVALID_YOUTUBE_CASES = [
  'http://youtu.be/yXaZSsFPZRQ',
  'https://notyoutube.com/watch?v=yXaZSsFPZRQ',
  'https://youtube.com.evil.com/watch?v=yXaZSsFPZRQ',
  'https://youtu.be.evil.com/yXaZSsFPZRQ',
  '<iframe src="https://www.youtube.com/embed/yXaZSsFPZRQ"></iframe>',
  'https://www.youtube.com/@nghiathanh',
  'https://www.youtube.com/channel/UC1234567890123456789012',
  'https://www.youtube.com/playlist?list=PL1234567890',
  'https://www.youtube.com/watch?list=PL1234567890',
  'https://youtu.be/tooShort',
  'https://youtu.be/yXaZSsFPZRQ/extra',
  'javascript:alert(1)',
];

const SAMPLE_GUIDE_TEXT = [
  '1. Chuẩn bị trước khi thực hiện',
  '- Điện thoại thông minh có kết nối Internet.',
  '• Ứng dụng ngân hàng có chức năng quét mã QR.',
  '',
  '2. Tra cứu hồ sơ trên thiết bị tại quầy',
  'Người dân có thể lựa chọn một trong hai cách sau (áp dụng từ ngày 14.12.2026 với mức phí 3.5 nghìn đồng, nhóm BHXH – BHYT):',
  'Cách 1: Quét mã hồ sơ.',
  'Cách 2: Nhập mã thủ công.',
  '',
  'Lưu ý: Không chèn <b>HTML</b> hay tự mở https://example.com',
].join('\r\n');

function plain(val) {
  return JSON.parse(JSON.stringify(val));
}

test('Mini App and Admin post formatters share identical YouTube URL validation and content parsing', async () => {
  const miniApp = await loadEsm('src/features/posts/post-format.js');
  const admin = await loadEsm('admin/src/utils/postFormat.js');

  for (const url of ['', '   ', null, undefined]) {
    const r1 = plain(miniApp.parseYouTubeUrl(url));
    const r2 = plain(admin.parseYouTubeUrl(url));
    assert.equal(r1.status, 'empty');
    assert.deepEqual(r1, r2);
  }

  for (const url of VALID_YOUTUBE_CASES) {
    const r1 = plain(miniApp.parseYouTubeUrl(url));
    const r2 = plain(admin.parseYouTubeUrl(url));
    assert.equal(r1.status, 'valid', `Expected valid: ${url}`);
    assert.equal(r1.videoId, 'yXaZSsFPZRQ');
    assert.equal(r1.embedUrl, 'https://www.youtube.com/embed/yXaZSsFPZRQ');
    assert.equal(r1.canonicalUrl, 'https://youtu.be/yXaZSsFPZRQ');
    assert.deepEqual(r1, r2);
  }

  for (const url of INVALID_YOUTUBE_CASES) {
    const r1 = plain(miniApp.parseYouTubeUrl(url));
    const r2 = plain(admin.parseYouTubeUrl(url));
    assert.equal(r1.status, 'invalid', `Expected invalid: ${url}`);
    assert.equal(r1.videoId, null);
    assert.ok(r1.error && r1.error.length > 0);
    assert.deepEqual(r1, r2);
  }

  const blocks1 = plain(miniApp.parsePostContent(SAMPLE_GUIDE_TEXT));
  const blocks2 = plain(admin.parsePostContent(SAMPLE_GUIDE_TEXT));
  assert.deepEqual(blocks1, blocks2);

  assert.deepEqual(blocks1, [
    { type: 'heading', text: '1. Chuẩn bị trước khi thực hiện' },
    {
      type: 'list',
      items: [
        'Điện thoại thông minh có kết nối Internet.',
        'Ứng dụng ngân hàng có chức năng quét mã QR.',
      ],
    },
    { type: 'heading', text: '2. Tra cứu hồ sơ trên thiết bị tại quầy' },
    {
      type: 'paragraph',
      lines: [
        'Người dân có thể lựa chọn một trong hai cách sau (áp dụng từ ngày 14.12.2026 với mức phí 3.5 nghìn đồng, nhóm BHXH – BHYT):',
      ],
    },
    { type: 'step', label: 'Cách 1', separator: ': ', text: 'Quét mã hồ sơ.' },
    { type: 'step', label: 'Cách 2', separator: ': ', text: 'Nhập mã thủ công.' },
    {
      type: 'callout',
      label: 'Lưu ý',
      separator: ': ',
      text: 'Không chèn <b>HTML</b> hay tự mở https://example.com',
    },
  ]);

  // Kiểm tra nhãn mẫu chỉ kích hoạt khi có dấu hiệu rõ ràng
  assert.equal(miniApp.isSamplePost({ title: 'Video hướng dẫn thanh toán trực tuyến', content: 'Nội dung thật' }), false);
  assert.equal(admin.isSamplePost({ title: 'Video hướng dẫn thanh toán trực tuyến', content: 'Nội dung thật' }), false);
  assert.equal(miniApp.isSamplePost({ title: '[DỮ LIỆU MẪU] Tin thử', content: 'Nội dung' }), true);
  assert.equal(miniApp.isSamplePost({ title: 'Tin thử', isMock: true }), true);

  // Kiểm tra ánh xạ mã lỗi YouTube (100, 101, 150, 153, TIMEOUT)
  for (const code of [100, 101, 150, 153, 'TIMEOUT', 'LOAD_FAILED']) {
    const msg = miniApp.getYouTubeErrorMessage(code);
    assert.ok(typeof msg === 'string' && msg.length > 10);
  }
});

test('Mini App post detail and Admin posts page avoid unsafe HTML, remove static placeholder, and guard sample warning', () => {
  const postDetail = fs.readFileSync(path.join(project, 'src/pages/post-detail.jsx'), 'utf8');
  const postContent = fs.readFileSync(path.join(project, 'src/components/PostContent.jsx'), 'utf8');
  const ytPlayer = fs.readFileSync(path.join(project, 'src/components/YouTubePlayer.jsx'), 'utf8');
  const adminPosts = fs.readFileSync(path.join(project, 'admin/src/pages/PostsPage.jsx'), 'utf8');

  for (const [name, src] of [
    ['post-detail.jsx', postDetail],
    ['PostContent.jsx', postContent],
    ['YouTubePlayer.jsx', ytPlayer],
    ['PostsPage.jsx', adminPosts],
  ]) {
    assert.equal(src.includes('dangerouslySetInnerHTML'), false, `${name} must not use dangerouslySetInnerHTML`);
  }

  assert.equal(postDetail.includes('Video sẽ được cập nhật'), false);
  assert.equal(postDetail.includes('isSamplePost(post)'), true);
  assert.equal(postDetail.includes('PostContent'), true);
  assert.equal(postDetail.includes('YouTubePlayer'), true);

  assert.equal(ytPlayer.includes('VITE_ENABLE_YOUTUBE_EMBED'), true);
  assert.equal(ytPlayer.includes('https://www.youtube.com/iframe_api'), true);
  assert.equal(ytPlayer.includes('playsinline: 1'), true);
  assert.equal(ytPlayer.includes('autoplay: 0'), true);
  assert.equal(ytPlayer.includes('playerRef.current.destroy()'), true);

  assert.equal(adminPosts.includes('Xem trước Mini App'), true);
  assert.equal(adminPosts.includes('parseYouTubeUrl'), true);
});
