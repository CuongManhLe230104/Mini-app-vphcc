import { useEffect, useId, useRef, useState } from "react";
import PostImage from "./post-image";
import { getYouTubeErrorMessage, parseYouTubeUrl } from "../features/posts/post-format";

const YOUTUBE_API_SRC = "https://www.youtube.com/iframe_api";
const LOAD_TIMEOUT_MS = 12000;

let apiLoadPromise = null;

export function isYouTubeEmbedEnabled() {
  const raw = import.meta.env?.VITE_ENABLE_YOUTUBE_EMBED;
  if (raw === undefined || raw === null || raw === "") return true;
  return !["false", "0", "off", "no"].includes(String(raw).trim().toLowerCase());
}

function loadYouTubeIframeApi(timeoutMs = LOAD_TIMEOUT_MS) {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("LOAD_FAILED"));
  }
  if (window.YT && typeof window.YT.Player === "function") {
    return Promise.resolve(window.YT);
  }
  if (apiLoadPromise) {
    return apiLoadPromise;
  }

  apiLoadPromise = new Promise((resolve, reject) => {
    let settled = false;

    const finish = (err, yt) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err) {
        apiLoadPromise = null;
        reject(err);
      } else {
        resolve(yt);
      }
    };

    const timer = setTimeout(() => {
      finish(new Error("TIMEOUT"));
    }, timeoutMs);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try {
        if (typeof prevReady === "function") prevReady();
      } catch {
        // Bỏ qua lỗi từ callback cũ nếu có
      }
      if (window.YT && typeof window.YT.Player === "function") {
        finish(null, window.YT);
      } else {
        finish(new Error("LOAD_FAILED"));
      }
    };

    const existingScript = document.querySelector(`script[src="${YOUTUBE_API_SRC}"]`);
    if (!existingScript) {
      const script = document.createElement("script");
      script.src = YOUTUBE_API_SRC;
      script.async = true;
      script.onerror = () => finish(new Error("LOAD_FAILED"));
      document.head.appendChild(script);
    }
  });

  return apiLoadPromise;
}

export default function YouTubePlayer({ videoUrl, title = "Video hướng dẫn", thumbnail = "" }) {
  const parsed = parseYouTubeUrl(videoUrl);
  const embedEnabled = isYouTubeEmbedEnabled();
  const [status, setStatus] = useState("idle"); // idle | loading | ready | error
  const [errorCode, setErrorCode] = useState(null);
  const [playSession, setPlaySession] = useState(0);
  const mountRef = useRef(null);
  const playerRef = useRef(null);
  const containerId = useId();

  useEffect(() => {
    setPlaySession(0);
    setStatus("idle");
    setErrorCode(null);
  }, [parsed.videoId]);

  useEffect(() => {
    if (playSession === 0 || !parsed.videoId || !embedEnabled) return undefined;

    let cancelled = false;
    let readyTimer = null;

    const destroyPlayer = () => {
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Bỏ qua nếu iframe đã bị gỡ khỏi DOM
        }
        playerRef.current = null;
      }
    };

    const initPlayer = async () => {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        if (!cancelled) {
          setErrorCode("LOAD_FAILED");
          setStatus("error");
        }
        return;
      }

      try {
        const YT = await loadYouTubeIframeApi(LOAD_TIMEOUT_MS);
        if (cancelled || !mountRef.current) return;

        destroyPlayer();
        mountRef.current.innerHTML = "";
        const target = document.createElement("div");
        target.id = `yt-player-${containerId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
        target.style.width = "100%";
        target.style.height = "100%";
        mountRef.current.appendChild(target);

        readyTimer = setTimeout(() => {
          if (!cancelled) {
            destroyPlayer();
            setErrorCode("TIMEOUT");
            setStatus("error");
          }
        }, LOAD_TIMEOUT_MS);

        const playerVars = {
          autoplay: 0,
          controls: 1,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          fs: 1,
        };
        if (typeof window !== "undefined" && window.location?.origin && window.location.origin !== "null") {
          playerVars.origin = window.location.origin;
        }

        playerRef.current = new YT.Player(target, {
          width: "100%",
          height: "100%",
          videoId: parsed.videoId,
          host: "https://www.youtube.com",
          playerVars,
          events: {
            onReady: (event) => {
              if (cancelled) return;
              clearTimeout(readyTimer);
              setStatus("ready");
              try {
                event.target?.playVideo?.();
              } catch {
                // Thiết bị di động có thể yêu cầu chạm trực tiếp nút phát
              }
            },
            onError: (event) => {
              if (cancelled) return;
              clearTimeout(readyTimer);
              destroyPlayer();
              setErrorCode(event?.data ?? "UNKNOWN");
              setStatus("error");
            },
          },
        });
      } catch (err) {
        if (!cancelled) {
          clearTimeout(readyTimer);
          setErrorCode(err?.message === "TIMEOUT" ? "TIMEOUT" : "LOAD_FAILED");
          setStatus("error");
        }
      }
    };

    initPlayer();

    return () => {
      cancelled = true;
      clearTimeout(readyTimer);
      destroyPlayer();
    };
  }, [playSession, parsed.videoId, embedEnabled, containerId]);

  if (parsed.status === "empty") {
    return null;
  }

  if (parsed.status === "invalid") {
    return (
      <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-[15px] leading-[1.55] text-amber-900">
        <p className="font-semibold mb-1">Không thể hiển thị video</p>
        <p className="text-sm text-amber-800">{parsed.error}</p>
        <p className="text-sm text-amber-800 mt-1">
          Bạn vẫn có thể đọc đầy đủ nội dung hướng dẫn ở bên dưới.
        </p>
      </div>
    );
  }

  if (!embedEnabled) {
    return (
      <div className="mb-4">
        {thumbnail && (
          <PostImage src={thumbnail} alt={title} className="w-full h-auto rounded-xl mb-3" />
        )}
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-sm leading-relaxed text-gray-700">
          Trình phát video đang tạm tắt. Bạn có thể xem đầy đủ hướng dẫn dạng chữ ở bên dưới.
        </div>
      </div>
    );
  }

  const handleRequestPlay = () => {
    setErrorCode(null);
    setStatus("loading");
    setPlaySession((n) => n + 1);
  };

  return (
    <div className="mb-4">
      <div
        className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-900"
        style={{ minWidth: 200, minHeight: 200 }}
      >
        {status === "idle" && (
          <div className="relative w-full h-full flex items-center justify-center">
            {thumbnail && (
              <PostImage
                src={thumbnail}
                alt={title}
                className="absolute inset-0 w-full h-full object-cover opacity-75"
              />
            )}
            <div className="absolute inset-0 bg-slate-900/45" />
            <button
              type="button"
              onClick={handleRequestPlay}
              className="relative z-10 flex items-center gap-2.5 px-5 py-3 rounded-full bg-red-600 text-white font-semibold text-base shadow-lg active:opacity-85 transition-opacity"
              style={{ minHeight: 44, minWidth: 44 }}
              aria-label={`Phát video: ${title}`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>Xem video</span>
            </button>
          </div>
        )}

        {(status === "loading" || status === "ready") && (
          <>
            <div ref={mountRef} className="w-full h-full" />
            {status === "loading" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/85 text-white px-4 text-center">
                <div className="w-7 h-7 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <p className="text-sm">Đang tải video...</p>
              </div>
            )}
          </>
        )}

        {status === "error" && (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-slate-100 text-slate-800 p-4 text-center">
            <p className="font-semibold text-[15px] text-slate-900">Không thể phát video</p>
            <p className="text-sm leading-relaxed text-slate-700 max-w-sm">
              {getYouTubeErrorMessage(errorCode)}
            </p>
            <p className="text-xs text-slate-600">
              Bạn vẫn có thể đọc đầy đủ nội dung hướng dẫn ở bên dưới.
            </p>
            <button
              type="button"
              onClick={handleRequestPlay}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium active:opacity-85"
              style={{ minHeight: 44, minWidth: 112 }}
            >
              Thử lại
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
