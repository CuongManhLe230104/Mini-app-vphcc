import PostContent from "../components/PostContent";
import PostImage from "../components/post-image";
import YouTubePlayer from "../components/YouTubePlayer";
import { useApiResource } from "../components/use-api-resource";
import RemoteState from "../components/remote-state";
import { isSamplePost, parseYouTubeUrl } from "../features/posts/post-format";
import { useParams } from "react-router-dom";
import { Box, Header, Icon, Page, Text } from "zmp-ui";

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function PostTypeBadge({ type }) {
  const map = {
    news: { label: "Tin tức", className: "bg-blue-100 text-blue-700" },
    guide: { label: "Hướng dẫn", className: "bg-green-100 text-green-700" },
    video: { label: "Video", className: "bg-orange-100 text-orange-700" },
  };
  const t = map[type] ?? { label: type, className: "bg-gray-100 text-gray-600" };
  return (
    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${t.className}`}>
      {t.label}
    </span>
  );
}

function PostDetailPage() {
  const { id } = useParams();
  const resource = useApiResource(`/posts/${encodeURIComponent(id)}`);
  const post = resource.data && {
    ...resource.data,
    type: String(resource.data.type || "").toLowerCase(),
    tags: Array.isArray(resource.data.tags) ? resource.data.tags : [],
  };

  if (!post) {
    return (
      <Page className="bg-gray-50 page-with-header">
        <Header title="Chi tiết bài viết" />
        <RemoteState {...resource} empty />
      </Page>
    );
  }

  const publishedDate = formatDate(post.publishedAt);
  const parsedVideo = post.type === "video" ? parseYouTubeUrl(post.videoUrl) : { status: "empty" };
  const hasValidVideo = post.type === "video" && parsedVideo.status === "valid";
  const showSampleNotice = isSamplePost(post);

  return (
    <Page className="bg-gray-50 page-with-header">
      <Header title="Tin tức & Hướng dẫn" />

      <div className="pb-8">
        <Box className="mx-4 mt-4 bg-white rounded-2xl shadow-sm p-5">
          {/* Type badge */}
          <div className="mb-3">
            <PostTypeBadge type={post.type} />
          </div>

          {/* Tiêu đề */}
          <Text className="text-gray-900 font-bold text-xl leading-snug mb-3 break-words">
            {post.title}
          </Text>

          {/* Ngày đăng */}
          {publishedDate && (
            <div className="flex items-center gap-1.5 mb-4 pb-4 border-b border-gray-100">
              <Icon icon="zi-clock-1" className="text-gray-400" size={14} />
              <Text className="text-gray-400 text-sm">{publishedDate}</Text>
            </div>
          )}

          {/* Tóm tắt */}
          {post.summary && (
            <Text className="text-gray-600 text-base leading-relaxed italic mb-4 whitespace-pre-wrap break-words">
              {post.summary}
            </Text>
          )}

          {/* Ảnh bìa (ẩn nếu bài VIDEO đã có link hợp lệ để tránh lặp với vùng phát video) */}
          {!hasValidVideo && post.thumbnail && (
            <PostImage src={post.thumbnail} alt={post.title} className="w-full h-auto rounded-xl mb-4" />
          )}

          {/* Vùng phát video YouTube cho bài VIDEO */}
          {post.type === "video" && parsedVideo.status !== "empty" && (
            <YouTubePlayer
              videoUrl={post.videoUrl}
              title={post.title}
              thumbnail={post.thumbnail}
            />
          )}

          {/* Nội dung bài viết */}
          <PostContent content={post.content} />

          {/* Tags */}
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-gray-100">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="bg-gray-100 text-gray-500 text-xs px-2.5 py-1 rounded-full"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </Box>

        {showSampleNotice && (
          <Box className="mx-4 mt-3 bg-yellow-50 rounded-xl border border-yellow-200 p-3">
            <Text className="text-yellow-700 text-xs text-center">
              ⚠️ Nội dung mẫu — chưa qua quy trình duyệt chính thức
            </Text>
          </Box>
        )}
      </div>
    </Page>
  );
}

export default PostDetailPage;
