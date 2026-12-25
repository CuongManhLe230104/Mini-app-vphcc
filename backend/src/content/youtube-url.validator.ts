import { ValidateBy } from 'class-validator';

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

const YOUTU_BE_HOSTS = new Set(['youtu.be', 'www.youtu.be']);
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

export function extractYouTubeVideoId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || /[<>]/.test(trimmed) || /\s/.test(trimmed)) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;

  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split('/').filter(Boolean);
  let candidateId: string | null = null;

  if (YOUTU_BE_HOSTS.has(host)) {
    if (segments.length !== 1) return null;
    candidateId = segments[0];
  } else if (YOUTUBE_HOSTS.has(host)) {
    if (segments.length === 1 && segments[0] === 'watch') {
      candidateId = parsed.searchParams.get('v');
    } else if (segments.length === 2 && (segments[0] === 'shorts' || segments[0] === 'embed')) {
      candidateId = segments[1];
    } else {
      return null;
    }
  } else {
    return null;
  }

  return candidateId && VIDEO_ID_RE.test(candidateId) ? candidateId : null;
}

export function isYouTubeVideoUrl(value: unknown): boolean {
  return extractYouTubeVideoId(value) !== null;
}

export function IsYouTubeVideoUrl() {
  return ValidateBy({
    name: 'isYouTubeVideoUrl',
    validator: {
      validate: isYouTubeVideoUrl,
      defaultMessage: () =>
        'Liên kết video phải là đường dẫn YouTube HTTPS hợp lệ (youtu.be/, watch?v=, shorts/ hoặc embed/)',
    },
  });
}
