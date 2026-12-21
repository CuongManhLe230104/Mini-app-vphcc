const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

const YOUTU_BE_HOSTS = new Set(["youtu.be", "www.youtu.be"]);

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const SAMPLE_MARKER_RE = /\[DỮ LIỆU MẪU\]/i;

// Tiêu đề mục đánh số đứng riêng: "1. Tên mục" (không bắt ngày tháng 12.10.2026 hay số thập phân 3.5)
const NUMBERED_HEADING_RE = /^(\d{1,2})\.\s+(\S.*)$/;
// Gạch đầu dòng: "- nội dung" hoặc "• nội dung" ở đầu dòng (giữ nguyên dấu gạch giữa câu)
const BULLET_LINE_RE = /^[-•–—]\s+(\S.*)$/;
// Nhãn nhấn mạnh ở đầu dòng: "Lưu ý:" / "Cách 1:" / "Bước 1:"
const NOTE_LABEL_RE = /^(Lưu ý(?:\s+[^:]{1,24})?)(\s*:\s*)(.*)$/i;
const NOTE_STANDALONE_RE = /^(Lưu ý)\s*:?$/i;
const STEP_LABEL_RE = /^((?:Cách|Bước)\s+\d+)(\s*[:.\-–—]\s*|\s*$)(.*)$/i;

/**
 * Chuẩn hóa và kiểm tra URL YouTube hợp lệ.
 * Hỗ trợ: youtu.be/<id>, watch?v=<id>, shorts/<id>, embed/<id>.
 * Từ chối tên miền giả, mã HTML, link kênh, playlist không có video ID, hoặc ID không đủ 11 ký tự.
 */
export function parseYouTubeUrl(rawUrl) {
  if (rawUrl === null || rawUrl === undefined) {
    return { status: "empty", videoId: null, embedUrl: null, canonicalUrl: null, error: null };
  }

  const trimmed = String(rawUrl).trim();
  if (!trimmed) {
    return { status: "empty", videoId: null, embedUrl: null, canonicalUrl: null, error: null };
  }

  if (/[<>]/.test(trimmed) || /\s/.test(trimmed)) {
    return {
      status: "invalid",
      videoId: null,
      embedUrl: null,
      canonicalUrl: null,
      error: "Liên kết video không hợp lệ (không dán mã HTML hoặc khoảng trắng).",
    };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      status: "invalid",
      videoId: null,
      embedUrl: null,
      canonicalUrl: null,
      error: "Định dạng đường dẫn không hợp lệ. Vui lòng dán liên kết bắt đầu bằng https://.",
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      status: "invalid",
      videoId: null,
      embedUrl: null,
      canonicalUrl: null,
      error: "Liên kết video phải sử dụng giao thức https://.",
    };
  }

  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split("/").filter(Boolean);
  let candidateId = null;

  if (YOUTU_BE_HOSTS.has(host)) {
    if (segments.length === 1) {
      candidateId = segments[0];
    } else {
      return {
        status: "invalid",
        videoId: null,
        embedUrl: null,
        canonicalUrl: null,
        error: "Liên kết youtu.be phải trỏ trực tiếp tới một video cụ thể.",
      };
    }
  } else if (YOUTUBE_HOSTS.has(host)) {
    if (segments.length === 1 && segments[0] === "watch") {
      candidateId = parsed.searchParams.get("v");
      if (!candidateId) {
        return {
          status: "invalid",
          videoId: null,
          embedUrl: null,
          canonicalUrl: null,
          error: "Liên kết YouTube thiếu mã video (tham số v=).",
        };
      }
    } else if (segments.length === 2 && (segments[0] === "shorts" || segments[0] === "embed")) {
      candidateId = segments[1];
    } else if (segments[0] === "playlist" || segments[0] === "channel" || segments[0] === "c" || segments[0] === "user" || (segments[0] && segments[0].startsWith("@"))) {
      return {
        status: "invalid",
        videoId: null,
        embedUrl: null,
        canonicalUrl: null,
        error: "Không hỗ trợ liên kết kênh hoặc danh sách phát. Vui lòng dán liên kết của một video YouTube cụ thể.",
      };
    } else {
      return {
        status: "invalid",
        videoId: null,
        embedUrl: null,
        canonicalUrl: null,
        error: "Chỉ hỗ trợ liên kết video YouTube dạng youtu.be/, watch?v=, shorts/ hoặc embed/.",
      };
    }
  } else {
    return {
      status: "invalid",
      videoId: null,
      embedUrl: null,
      canonicalUrl: null,
      error: "Chỉ hỗ trợ liên kết từ tên miền YouTube hợp lệ (youtube.com hoặc youtu.be).",
    };
  }

  if (!candidateId || !VIDEO_ID_RE.test(candidateId)) {
    return {
      status: "invalid",
      videoId: null,
      embedUrl: null,
      canonicalUrl: null,
      error: "Mã video YouTube không hợp lệ (cần đúng 11 ký tự).",
    };
  }

  return {
    status: "valid",
    videoId: candidateId,
    embedUrl: `https://www.youtube.com/embed/${candidateId}`,
    canonicalUrl: `https://youtu.be/${candidateId}`,
    error: null,
  };
}

/**
 * Xác định bài viết có phải dữ liệu mẫu hay không.
 * Chỉ trả về true khi có cờ mẫu rõ ràng hoặc tiền tố/nhãn [DỮ LIỆU MẪU].
 */
export function isSamplePost(post) {
  if (!post || typeof post !== "object") return false;
  if (post.isMock === true || post.isSample === true) return true;
  return [post.title, post.summary, post.content].some(
    (field) => typeof field === "string" && SAMPLE_MARKER_RE.test(field),
  );
}

function isStandaloneNumberedHeading(line) {
  const match = line.match(NUMBERED_HEADING_RE);
  if (!match) return false;
  const rest = match[2].trim();
  if (!rest || rest.length > 120) return false;
  // Tránh nhận nhầm đoạn văn nhiều câu bắt đầu bằng số
  if (/[.!?]\s+\S/.test(rest)) return false;
  return true;
}

/**
 * Tách nội dung bài viết thuần văn bản thành các khối hiển thị giữ nguyên văn bản gốc.
 * Các loại khối:
 * - { type: 'heading', text }
 * - { type: 'list', items: string[] }
 * - { type: 'callout', label, separator, text }
 * - { type: 'step', label, separator, text }
 * - { type: 'paragraph', lines: string[] }
 */
export function parsePostContent(rawContent) {
  if (typeof rawContent !== "string") return [];
  const normalized = rawContent.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (!normalized.trim()) return [];

  const rawLines = normalized.split("\n");
  const blocks = [];
  let paragraphLines = [];
  let listItems = [];

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({ type: "paragraph", lines: paragraphLines });
      paragraphLines = [];
    }
  };

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push({ type: "list", items: listItems });
      listItems = [];
    }
  };

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    const bulletMatch = trimmed.match(BULLET_LINE_RE);
    if (bulletMatch) {
      flushParagraph();
      listItems.push(bulletMatch[1]);
      continue;
    }

    if (isStandaloneNumberedHeading(trimmed)) {
      flushParagraph();
      flushList();
      blocks.push({ type: "heading", text: trimmed });
      continue;
    }

    const noteMatch = trimmed.match(NOTE_LABEL_RE);
    if (noteMatch) {
      flushParagraph();
      flushList();
      blocks.push({
        type: "callout",
        label: noteMatch[1],
        separator: noteMatch[2],
        text: noteMatch[3],
      });
      continue;
    }

    const noteStandaloneMatch = trimmed.match(NOTE_STANDALONE_RE);
    if (noteStandaloneMatch) {
      flushParagraph();
      flushList();
      blocks.push({
        type: "callout",
        label: trimmed,
        separator: "",
        text: "",
      });
      continue;
    }

    const stepMatch = trimmed.match(STEP_LABEL_RE);
    if (stepMatch) {
      flushParagraph();
      flushList();
      blocks.push({
        type: "step",
        label: stepMatch[1],
        separator: stepMatch[2],
        text: stepMatch[3],
      });
      continue;
    }

    flushList();
    paragraphLines.push(trimmed);
  }

  flushParagraph();
  flushList();

  return blocks;
}

export const YOUTUBE_ERROR_MESSAGES = {
  2: "Liên kết video không hợp lệ.",
  5: "Thiết bị chưa hỗ trợ phát video trực tiếp trong trình duyệt này.",
  100: "Video không tồn tại hoặc đang ở chế độ riêng tư.",
  101: "Chủ sở hữu video chưa cho phép nhúng phát trong ứng dụng.",
  150: "Chủ sở hữu video chưa cho phép nhúng phát trong ứng dụng.",
  153: "Không xác thực được nguồn ứng dụng để phát video (mã lỗi 153).",
  TIMEOUT: "Tải video quá thời gian. Vui lòng kiểm tra kết nối mạng và thử lại.",
  LOAD_FAILED: "Không thể tải trình phát video lúc này. Vui lòng kiểm tra kết nối mạng và thử lại.",
  UNKNOWN: "Không thể phát video lúc này. Vui lòng thử lại sau.",
};

export function getYouTubeErrorMessage(code) {
  return YOUTUBE_ERROR_MESSAGES[code] || YOUTUBE_ERROR_MESSAGES.UNKNOWN;
}
