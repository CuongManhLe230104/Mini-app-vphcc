import { useState, useEffect, useCallback } from "react";
import { api, resolveMediaUrl } from "../services/api";
import { useToast } from "../contexts/ToastContext";
import { useAuth } from "../contexts/AuthContext";
import { isSamplePost, parsePostContent, parseYouTubeUrl } from "../utils/postFormat";

const STATUS_MAP = {
  DRAFT:     { label: "Nháp",       cls: "badge-neutral" },
  PENDING:   { label: "Chờ duyệt",  cls: "badge-warning" },
  PUBLISHED: { label: "Đã đăng",    cls: "badge-success" },
  REJECTED:  { label: "Từ chối",    cls: "badge-danger"  },
  ARCHIVED:  { label: "Lưu trữ",    cls: "badge-neutral" },
};

const TYPE_MAP = {
  NEWS:  { label: "Tin tức" },
  GUIDE: { label: "Hướng dẫn" },
  VIDEO: { label: "Video" },
};

function PostBadge({ status }) {
  const s = STATUS_MAP[status] || { label: status, cls: "badge-neutral" };
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}

function AdminPostContent({ content }) {
  if (typeof content !== "string" || !content.trim()) {
    return <p style={{ color: "#94a3b8", fontStyle: "italic" }}>Chưa có nội dung</p>;
  }
  const blocks = parsePostContent(content);
  if (blocks.length === 0) {
    return (
      <p style={{ fontSize: 16, lineHeight: 1.6, color: "#1e293b", whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: 0 }}>
        {content}
      </p>
    );
  }
  return (
    <div>
      {blocks.map((block, idx) => {
        if (block.type === "heading") {
          return (
            <h3
              key={idx}
              style={{
                fontSize: 18,
                lineHeight: 1.35,
                fontWeight: 700,
                color: "#0f172a",
                margin: idx === 0 ? "0 0 8px" : "20px 0 8px",
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
              }}
            >
              {block.text}
            </h3>
          );
        }
        if (block.type === "list") {
          return (
            <ul
              key={idx}
              style={{
                paddingLeft: 20,
                margin: "10px 0",
                fontSize: 16,
                lineHeight: 1.6,
                color: "#1e293b",
              }}
            >
              {block.items.map((item, i) => (
                <li key={i} style={{ marginBottom: 6, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                  {item}
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === "callout") {
          return (
            <div
              key={idx}
              style={{
                background: "#fffbeb",
                borderLeft: "4px solid #f59e0b",
                borderRadius: "0 8px 8px 0",
                padding: "10px 14px",
                margin: "12px 0",
                fontSize: 16,
                lineHeight: 1.6,
                color: "#1e293b",
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
              }}
            >
              <strong style={{ color: "#78350f" }}>
                {block.label}
                {block.separator}
              </strong>
              {block.text}
            </div>
          );
        }
        if (block.type === "step") {
          return (
            <p
              key={idx}
              style={{
                margin: "12px 0 6px",
                fontSize: 16,
                lineHeight: 1.6,
                color: "#1e293b",
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
              }}
            >
              <strong style={{ color: "#1e3a8a" }}>
                {block.label}
                {block.separator}
              </strong>
              {block.text}
            </p>
          );
        }
        return (
          <p
            key={idx}
            style={{
              margin: "10px 0",
              fontSize: 16,
              lineHeight: 1.6,
              color: "#1e293b",
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
            }}
          >
            {block.lines.join("\n")}
          </p>
        );
      })}
    </div>
  );
}

function PostMiniAppPreview({ data }) {
  const tags = Array.isArray(data.tags)
    ? data.tags
    : String(data.tags || "").split(",").map(t => t.trim()).filter(Boolean);
  const isVideo = data.type === "VIDEO";
  const parsedVideo = isVideo ? parseYouTubeUrl(data.videoUrl) : { status: "empty" };
  const hasValidVideo = isVideo && parsedVideo.status === "valid";
  const showSample = isSamplePost(data);

  return (
    <div style={{ maxWidth: 430, margin: "0 auto", background: "#f8fafc", padding: 16, borderRadius: 16, border: "1px solid #e2e8f0" }}>
      <div style={{ background: "#ffffff", borderRadius: 16, padding: 20, boxShadow: "0 1px 3px rgba(15,23,42,0.08)" }}>
        <div style={{ marginBottom: 10 }}>
          <span className="badge badge-primary">{TYPE_MAP[data.type]?.label || data.type}</span>
        </div>
        <h2 style={{ fontSize: 20, lineHeight: 1.35, fontWeight: 700, color: "#0f172a", margin: "0 0 10px", overflowWrap: "anywhere" }}>
          {data.title || "(Chưa nhập tiêu đề)"}
        </h2>
        {data.summary && (
          <p style={{ fontSize: 15, lineHeight: 1.55, color: "#475569", fontStyle: "italic", margin: "0 0 14px", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {data.summary}
          </p>
        )}

        {!hasValidVideo && data.thumbnail && (
          <img
            src={resolveMediaUrl(data.thumbnail)}
            alt="Ảnh đại diện bài viết"
            style={{ width: "100%", maxHeight: 240, objectFit: "cover", borderRadius: 12, marginBottom: 14, display: "block" }}
          />
        )}

        {isVideo && parsedVideo.status === "valid" && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", minHeight: 200, borderRadius: 12, overflow: "hidden", background: "#0f172a", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#fff", textAlign: "center", padding: 16 }}>
              {data.thumbnail && (
                <img
                  src={resolveMediaUrl(data.thumbnail)}
                  alt=""
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.45 }}
                />
              )}
              <div style={{ position: "relative", zIndex: 1 }}>
                <div style={{ display: "inline-block", background: "#dc2626", color: "#fff", padding: "8px 18px", borderRadius: 999, fontWeight: 600, fontSize: 14, marginBottom: 8 }}>
                  ▶ Xem video
                </div>
                <div style={{ fontSize: 12, color: "#e2e8f0" }}>
                  YouTube ID: <code>{parsedVideo.videoId}</code>
                </div>
              </div>
            </div>
            <p style={{ fontSize: 12, color: "#475569", margin: "6px 0 0" }}>
              Liên kết hợp lệ về định dạng. Cần kiểm tra quyền cho phép nhúng thực tế trên Zalo Mini App.
            </p>
          </div>
        )}

        {isVideo && parsedVideo.status === "invalid" && (
          <div style={{ marginBottom: 14, padding: 12, borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 13 }}>
            <strong>Lỗi định dạng URL video:</strong> {parsedVideo.error}
          </div>
        )}

        <AdminPostContent content={data.content} />

        {tags.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 18, paddingTop: 14, borderTop: "1px solid #f1f5f9" }}>
            {tags.map((tag) => (
              <span key={tag} style={{ background: "#f1f5f9", color: "#64748b", fontSize: 12, padding: "4px 10px", borderRadius: 999 }}>
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {showSample && (
        <div style={{ marginTop: 10, background: "#fefce8", border: "1px solid #fde047", borderRadius: 10, padding: 10, textAlign: "center", fontSize: 12, color: "#854d0e" }}>
          ⚠️ Nội dung mẫu — chưa qua quy trình duyệt chính thức
        </div>
      )}
    </div>
  );
}

// ───── Post Form Modal ─────
function PostFormModal({ item, isSuperAdmin, onClose, onSaved }) {
  const { success: toastOk, error: toastErr } = useToast();
  const isEdit = Boolean(item?.id);
  const isLivePublished = isEdit && item?.status === "PUBLISHED";
  const isPendingState = isEdit && (item?.revisionStatus || item?.status) === "PENDING";
  const editing = item?.revision || item;
  const [form, setForm] = useState({
    type: editing?.type ?? "NEWS",
    title: editing?.title ?? "",
    summary: editing?.summary ?? "",
    content: editing?.content ?? "",
    thumbnail: editing?.thumbnail ?? "",
    videoUrl: editing?.videoUrl ?? "",
    tags: Array.isArray(editing?.tags) ? editing.tags.join(", ") : "",
    isHighlighted: editing?.isHighlighted ?? false,
  });
  const [savingMode, setSavingMode] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState("");
  const [formError, setFormError] = useState("");
  const [previewMode, setPreviewMode] = useState(false);
  const saving = Boolean(savingMode);
  const videoCheck = form.type === "VIDEO" ? parseYouTubeUrl(form.videoUrl) : { status: "empty" };
  const handleImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImageError("");
    if (!/\.(jpe?g|png|webp)$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
      setImageError("Chọn ảnh JPG, PNG hoặc WebP có dung lượng tối đa 5 MB.");
      return;
    }
    setUploading(true);
    try {
      const result = await api.uploadPostImage(file);
      if (!result?.url) throw new Error("Máy chủ chưa trả về đường dẫn ảnh");
      setForm(p => ({ ...p, thumbnail: result.url }));
    } catch (err) {
      setImageError(err.status === 413 ? "Ảnh vượt quá dung lượng cho phép (5 MB)." : err.message);
    } finally { setUploading(false); }
  };

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
  const setBool = k => e => setForm(p => ({ ...p, [k]: e.target.checked }));

  const handleSave = async (mode) => {
    if (uploading || saving) return;
    setFormError("");

    if (!form.title.trim()) {
      const msg = "Tiêu đề không được để trống";
      setFormError(msg);
      toastErr(msg);
      setPreviewMode(false);
      return;
    }
    if (!form.content.trim()) {
      const msg = "Nội dung không được để trống";
      setFormError(msg);
      toastErr(msg);
      setPreviewMode(false);
      return;
    }
    if (form.type === "VIDEO" && videoCheck.status === "invalid") {
      setFormError(videoCheck.error);
      toastErr(videoCheck.error);
      setPreviewMode(false);
      return;
    }

    setSavingMode(mode);
    try {
      const payload = {
        type: form.type,
        title: form.title.trim(),
        summary: form.summary,
        content: form.content.trim(),
        thumbnail: form.thumbnail,
        videoUrl: form.type === "VIDEO"
          ? (videoCheck.status === "valid" ? videoCheck.canonicalUrl : "")
          : "",
        tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
        isHighlighted: form.isHighlighted,
      };

      if (mode === "publish" && isSuperAdmin) {
        if (isEdit) {
          await api.publishExistingPostNow(item.id, { ...payload, version: item.version });
          toastOk(isLivePublished ? "Đã cập nhật bài viết đang công khai" : "Đã đăng bài viết lên Mini App");
        } else {
          await api.publishPostNow(payload);
          toastOk("Đã đăng bài viết lên Mini App");
        }
      } else if (isEdit) {
        await api.updatePost(item.id, { ...payload, version: item.version });
        toastOk(
          isLivePublished
            ? "Đã lưu bản sửa; bản đang công khai vẫn giữ nguyên cho đến khi cập nhật"
            : "Đã cập nhật bản nháp",
        );
      } else {
        await api.createDraft(payload);
        toastOk("Đã lưu nháp");
      }
      onSaved();
    } catch (err) {
      if (err.status === 409) {
        setFormError(
          "Bài viết vừa được người khác cập nhật (xung đột phiên bản). Nội dung bạn đang soạn vẫn được giữ lại để đối chiếu — vui lòng mở danh sách ở tab khác hoặc tải lại trước khi lưu.",
        );
      } else if (err.code === "NETWORK_ERROR") {
        setFormError(
          "Mất kết nối tới máy chủ sau khi gửi yêu cầu. Vui lòng kiểm tra lại danh sách bài viết trước khi thử lại để tránh tạo trùng.",
        );
      } else {
        setFormError(err.message);
      }
      toastErr(err.message);
    } finally {
      setSavingMode(null);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && !uploading && !saving && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <div className="modal-title">{isEdit ? "Xem / Soạn lại bài viết" : "Soạn bài mới"}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              className={`btn btn-sm ${previewMode ? "btn-primary" : "btn-ghost"}`}
              disabled={saving}
              onClick={() => setPreviewMode(v => !v)}
            >
              {previewMode ? "Quay lại soạn thảo" : "Xem trước Mini App"}
            </button>
            <button type="button" className="modal-close" disabled={uploading || saving} onClick={onClose}>×</button>
          </div>
        </div>
        <form onSubmit={e => e.preventDefault()} style={{ display: "contents" }}>
          <div className="modal-body">
            {formError && (
              <div
                role="alert"
                style={{
                  marginBottom: 14,
                  padding: "10px 14px",
                  borderRadius: 8,
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  fontSize: 13.5,
                  lineHeight: 1.5,
                }}
              >
                {formError}
              </div>
            )}
            {previewMode ? (
              <div>
                <p style={{ fontSize: 13, color: "#475569", marginTop: 0, marginBottom: 12 }}>
                  {isSuperAdmin
                    ? "Bản xem trước mô phỏng hiển thị trên Zalo Mini App. Nhấn Đăng bài / Cập nhật bài viết để công khai ngay, hoặc Lưu nháp / Lưu bản sửa để giữ riêng chưa công khai."
                    : "Bản xem trước mô phỏng hiển thị trên Zalo Mini App. Bản đang soạn chỉ công khai sau khi được duyệt."}
                </p>
                <PostMiniAppPreview data={form} />
              </div>
            ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div className="form-group">
                <label className="form-label required">Loại bài</label>
                <select className="form-select" value={form.type} onChange={set("type")}>
                  {Object.entries(TYPE_MAP).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Thẻ (tags)</label>
                <input className="form-input" value={form.tags} onChange={set("tags")} placeholder="tag1, tag2, ..." />
              </div>
              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label className="form-label required">Tiêu đề</label>
                <input className="form-input" value={form.title} onChange={set("title")} required placeholder="Tiêu đề bài viết" />
              </div>
              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label className="form-label">Tóm tắt</label>
                <textarea className="form-textarea" value={form.summary} onChange={set("summary")} rows={2} placeholder="Mô tả ngắn hiển thị ở danh sách" />
              </div>
              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label className="form-label required">Nội dung</label>
                <textarea className="form-textarea" value={form.content} onChange={set("content")} required rows={8} placeholder="Nội dung bài viết..." />
                <div style={{ marginTop: 8, padding: "10px 12px", borderRadius: 8, background: "#f8fafc", border: "1px solid #e2e8f0", fontSize: 13, color: "#475569", lineHeight: 1.55 }}>
                  <strong>Quy ước định dạng trên Mini App:</strong> Nhấn <code>Enter</code> để xuống dòng, để một dòng trống giữa các đoạn; bắt đầu dòng bằng <code>1. Tên mục</code> để nhấn đậm tiêu đề mục; dùng <code>- </code> hoặc <code>• </code> ở đầu dòng cho danh sách gạch đầu dòng; dùng <code>Lưu ý:</code>, <code>Cách 1:</code>, <code>Bước 1:</code> ở đầu dòng để nhấn mạnh.
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="post-image">Ảnh đại diện bài viết</label>
                <input id="post-image" className="form-input" type="file" accept="image/jpeg,image/png,image/webp"
                  disabled={uploading || saving} onChange={handleImage} />
                <p style={{ fontSize: 13, color: "#64748b", marginTop: 8 }}>JPG, PNG hoặc WebP · Tối đa 5 MB. Chọn ảnh rồi lưu nháp để gắn vào bài.</p>
                {uploading && <p role="status">Đang tải ảnh lên…</p>}
                {imageError && <p role="alert" style={{ color: "#b91c1c" }}>{imageError}</p>}
                {form.thumbnail && (
                  <div style={{ marginTop: 12 }}>
                    <img src={resolveMediaUrl(form.thumbnail)} alt="Ảnh đại diện đang chọn" style={{ width: "100%", maxHeight: 240, objectFit: "contain", borderRadius: 8 }} />
                    <button type="button" className="btn btn-ghost" disabled={uploading || saving}
                      onClick={() => { setForm(p => ({ ...p, thumbnail: "" })); setImageError(""); }}>Gỡ ảnh khỏi bài</button>
                  </div>
                )}
              </div>
              {form.type === "VIDEO" && (
                <div className="form-group">
                  <label className="form-label">URL video YouTube</label>
                  <input className="form-input" value={form.videoUrl} onChange={set("videoUrl")} placeholder="https://youtu.be/... hoặc https://www.youtube.com/watch?v=..." type="text" />
                  <p style={{ fontSize: 12, color: "#64748b", marginTop: 6 }}>
                    Hỗ trợ liên kết video YouTube dạng <code>youtu.be/</code>, <code>watch?v=</code>, <code>shorts/</code> hoặc <code>embed/</code>.
                  </p>
                  {videoCheck.status === "valid" && (
                    <div role="status" style={{ marginTop: 8, padding: "8px 10px", borderRadius: 8, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", fontSize: 12.5, lineHeight: 1.5 }}>
                      <div><strong>Định dạng liên kết hợp lệ</strong> · Mã video: <code>{videoCheck.videoId}</code></div>
                      <div style={{ color: "#3f6212", marginTop: 2 }}>
                        Lưu ý: Hệ thống chỉ kiểm tra định dạng liên kết. Quyền cho phép nhúng trong Zalo phụ thuộc cài đặt của chủ video trên YouTube và cần kiểm tra trên thiết bị thật.
                      </div>
                    </div>
                  )}
                  {videoCheck.status === "invalid" && (
                    <p role="alert" style={{ marginTop: 8, color: "#b91c1c", fontSize: 13 }}>
                      <strong>Lỗi định dạng link:</strong> {videoCheck.error}
                    </p>
                  )}
                </div>
              )}
              <div className="form-group">
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                  <input type="checkbox" checked={form.isHighlighted} onChange={setBool("isHighlighted")} style={{ width: 16, height: 16 }} />
                  <span className="form-label" style={{ margin: 0 }}>Bài nổi bật (hiển thị đầu trang chủ)</span>
                </label>
              </div>
            </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" disabled={uploading || saving} onClick={onClose}>Hủy</button>
            {(!isSuperAdmin || !isPendingState) && (
              <button
                type="button"
                className={isSuperAdmin ? "btn btn-secondary" : "btn btn-primary"}
                disabled={saving || uploading || (form.type === "VIDEO" && videoCheck.status === "invalid")}
                onClick={() => handleSave("draft")}
              >
                {savingMode === "draft"
                  ? "Đang lưu..."
                  : isLivePublished
                    ? "Lưu bản sửa"
                    : "Lưu nháp"}
              </button>
            )}
            {isSuperAdmin && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving || uploading || (form.type === "VIDEO" && videoCheck.status === "invalid")}
                onClick={() => handleSave("publish")}
              >
                {savingMode === "publish"
                  ? (isLivePublished ? "Đang cập nhật..." : "Đang đăng...")
                  : (isLivePublished ? "Cập nhật bài viết" : "Đăng bài")}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

// ───── Reject Modal ─────
function RejectModal({ item, onClose, onDone }) {
  const { success: toastOk, error: toastErr } = useToast();
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const handle = async () => {
    setLoading(true);
    try {
      await api.rejectPost(item.id, note, item.version);
      toastOk("Đã từ chối bài viết");
      onDone();
    } catch (err) { toastErr(err.message); }
    finally { setLoading(false); }
  };
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-sm">
        <div className="modal-header">
          <div className="modal-title">Từ chối bài viết</div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Lý do từ chối</label>
            <textarea className="form-textarea" value={note} onChange={e => setNote(e.target.value)} rows={4} placeholder="Nhập lý do từ chối..." />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Hủy</button>
          <button className="btn btn-danger" onClick={handle} disabled={loading}>
            {loading ? "Đang xử lý..." : "Từ chối"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ───── Main ─────
export default function PostsPage() {
  const { user } = useAuth();
  const { success: toastOk, error: toastErr } = useToast();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [previewBusy, setPreviewBusy] = useState(false);

  const limit = 10;
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const isReviewer = ["SUPER_ADMIN", "REVIEWER"].includes(user?.role);
  const isEditor   = ["SUPER_ADMIN", "EDITOR"].includes(user?.role);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getPostsAdmin({ page, limit, status: statusFilter || undefined, type: typeFilter || undefined });
      if (page > 1 && page > Math.max(1, res.totalPages ?? 1)) {
        setPage(Math.max(1, res.totalPages ?? 1));
        return;
      }
      setPosts(res.data ?? []);
      setTotalPages(res.totalPages ?? 1);
    } catch (err) { toastErr(err.message); }
    finally { setLoading(false); }
  }, [page, statusFilter, typeFilter]);

  useEffect(() => { load(); }, [load]);

  const action = async (fn, successMsg) => {
    try { await fn(); toastOk(successMsg); load(); }
    catch (err) { toastErr(err.message); }
  };

  const removePost = async () => {
    if (deleting || !modal?.item) return;
    setDeleting(true);
    try {
      await api.deletePost(modal.item.id);
      toastOk('Đã xóa bài khỏi Mini App và chuyển vào Lưu trữ');
      setModal(null);
      await load();
    } catch (err) { toastErr(err.message); }
    finally { setDeleting(false); }
  };

  const fmtDate = (d) => d ? new Date(d).toLocaleDateString("vi-VN") : "—";

  return (
    <>
      {/* Toolbar */}
      <div className="page-toolbar">
        <div className="page-toolbar-left">
          <select className="form-select" style={{ width: 160 }} value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">Đang quản lý (chưa xóa)</option>
            {Object.entries(STATUS_MAP).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <select className="form-select" style={{ width: 150 }} value={typeFilter} onChange={e => { setTypeFilter(e.target.value); setPage(1); }}>
            <option value="">Tất cả loại</option>
            {Object.entries(TYPE_MAP).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        <div className="page-toolbar-right">
          {isEditor && (
            <button className="btn btn-primary" onClick={() => setModal({ type: "form", item: null })}>
              + Soạn bài mới
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0 }}>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Tiêu đề</th>
                <th>Loại</th>
                <th>Trạng thái</th>
                <th>Tác giả</th>
                <th>Ngày tạo</th>
                <th style={{ width: 200 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6}><div className="loading-full"><span className="spinner" /> Đang tải...</div></td></tr>
              ) : posts.length === 0 ? (
                <tr><td colSpan={6}><div className="empty-state"><div>Chưa có bài viết nào</div></div></td></tr>
              ) : posts.map(p => (
                <tr key={p.id}>
                  <td style={{ maxWidth: 300 }}>
                    <div className="truncate" title={p.title} style={{ fontWeight: 500 }}>{p.title}</div>
                    {p.isHighlighted && <span className="badge badge-primary" style={{ marginTop: 4 }}>Nổi bật</span>}
                  </td>
                  <td>{TYPE_MAP[p.type]?.label || p.type}</td>
                  <td><PostBadge status={p.status} />{p.revisionStatus && <div>Bản sửa: <PostBadge status={p.revisionStatus} /></div>}{p.rejectionNote && <div>{p.rejectionNote}</div>}</td>
                  <td style={{ fontSize: "var(--font-size-sm)" }}>{p.author?.fullName || "—"}</td>
                  <td style={{ fontSize: "var(--font-size-sm)", whiteSpace: "nowrap" }}>{fmtDate(p.createdAt)}</td>
                  <td>
                    <div className="table-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: "preview", item: p })}>Xem</button>
                      {!isSuperAdmin && isEditor && (p.revisionAuthorId || p.authorId) === user?.id && ["DRAFT", "REJECTED"].includes(p.revisionStatus || p.status) && (
                        <button className="btn btn-ghost btn-sm" onClick={() => action(() => api.submitPost(p.id, p.version), "Đã gửi duyệt")}>
                          Gửi duyệt
                        </button>
                      )}
                      {!isSuperAdmin && isReviewer && (p.revisionStatus || p.status) === "PENDING" && <>
                        <button className="btn btn-success btn-sm" onClick={() => action(() => api.publishPost(p.id, p.version), "Đã xuất bản")}>
                          Duyệt
                        </button>
                        <button className="btn btn-ghost btn-sm" style={{ color: "var(--danger)" }}
                          onClick={() => setModal({ type: "reject", item: p })}>
                          Từ chối
                        </button>
                      </>}
                      {isEditor && !["ARCHIVED", "PENDING"].includes(p.revisionStatus || p.status) && (isSuperAdmin || (p.revisionAuthorId || p.authorId) === user?.id) && (
                        <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: "form", item: p })}>
                          Sửa
                        </button>
                      )}
                      {isReviewer && p.status !== "ARCHIVED" && (
                        <button className="btn btn-danger btn-sm" onClick={() => setModal({ type: "delete", item: p })}>
                          Gỡ bài
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="pagination" style={{ padding: "12px 16px" }}>
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage(p => p-1)}>‹</button>
            {Array.from({ length: totalPages }, (_, i) => i+1).map(n => (
              <button key={n} className={`pagination-btn ${n===page?"active":""}`} onClick={() => setPage(n)}>{n}</button>
            ))}
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setPage(p => p+1)}>›</button>
          </div>
        )}
      </div>

      {modal?.type === "preview" && (() => {
        const current = modal.item.revision || modal.item;
        const videoCheck = current.type === "VIDEO" ? parseYouTubeUrl(current.videoUrl) : { status: "empty" };
        const isPendingLegacy = modal.item.status !== "ARCHIVED" && (modal.item.revisionStatus || modal.item.status) === "PENDING";
        const handlePendingAction = async (fn, msg) => {
          if (previewBusy) return;
          setPreviewBusy(true);
          try {
            await fn();
            toastOk(msg);
            setModal(null);
            await load();
          } catch (err) {
            toastErr(err.message);
          } finally {
            setPreviewBusy(false);
          }
        };
        return (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && !previewBusy && setModal(null)}><div className="modal modal-lg" role="dialog" aria-modal="true" aria-label="Xem nội dung bài viết">
          <div className="modal-header"><div className="modal-title">Nội dung đang quản lý — phiên bản {modal.item.version}</div><button className="modal-close" disabled={previewBusy} onClick={() => setModal(null)}>×</button></div>
          <div className="modal-body">
            {modal.item.revision && (
              <p style={{ marginTop: 0, padding: "8px 12px", borderRadius: 8, background: "#fefce8", border: "1px solid #fde047", color: "#854d0e", fontSize: 13 }}>
                Bản sửa bên dưới chưa thay thế nội dung đang công khai cho đến khi được cập nhật.
              </p>
            )}
            <p style={{ fontSize: 13, color: "#475569", marginTop: 0 }}>
              Loại: <strong>{TYPE_MAP[current.type]?.label || current.type}</strong> · Nổi bật: <strong>{current.isHighlighted ? "Có" : "Không"}</strong> · Video: {current.videoUrl ? <code>{current.videoUrl}</code> : "Không có"}
              {videoCheck.status === "valid" && ` (Hợp lệ · ID: ${videoCheck.videoId})`}
              {videoCheck.status === "invalid" && ` (Lỗi định dạng: ${videoCheck.error})`}
            </p>
            <PostMiniAppPreview data={current} />
            {modal.item.revision && (
              <details style={{ marginTop: 16 }}>
                <summary style={{ cursor: "pointer", fontWeight: 600 }}>Xem bản đang công khai hiện tại</summary>
                <div style={{ marginTop: 12 }}>
                  <PostMiniAppPreview data={modal.item} />
                </div>
              </details>
            )}
          </div>
          <div className="modal-footer">
            {isSuperAdmin && isPendingLegacy && (
              <>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={previewBusy}
                  onClick={() =>
                    handlePendingAction(
                      () => api.returnPostToDraft(modal.item.id, modal.item.version),
                      "Đã đưa bài chờ duyệt về nháp — bạn có thể mở Sửa ngay",
                    )
                  }
                >
                  {previewBusy ? "Đang xử lý..." : "Đưa về nháp để sửa"}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={previewBusy}
                  onClick={() =>
                    handlePendingAction(
                      () => api.publishExistingPostNow(modal.item.id, { version: modal.item.version }),
                      modal.item.status === "PUBLISHED" ? "Đã cập nhật bài viết đang công khai" : "Đã đăng bài viết lên Mini App",
                    )
                  }
                >
                  {previewBusy ? "Đang xử lý..." : (modal.item.status === "PUBLISHED" ? "Cập nhật bài viết" : "Đăng bài")}
                </button>
              </>
            )}
            <button type="button" className="btn btn-ghost" disabled={previewBusy} onClick={() => setModal(null)}>Đóng</button>
          </div>
        </div></div>
        );
      })()}
      {modal?.type === "delete" && (
        <div className="modal-overlay">
          <div className="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="delete-post-title">
            <div className="modal-header"><div className="modal-title" id="delete-post-title">Gỡ bài viết?</div></div>
            <div className="modal-body">
              <p><strong>{modal.item.title}</strong></p>
              <p>Bài sẽ được gỡ khỏi Mini App khi tải lại dữ liệu và chuyển vào mục Lưu trữ. Nội dung vẫn được giữ lại.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" disabled={deleting} onClick={() => setModal(null)}>Hủy</button>
              <button className="btn btn-danger" disabled={deleting} onClick={removePost}>{deleting ? "Đang gỡ..." : "Xác nhận gỡ bài"}</button>
            </div>
          </div>
        </div>
      )}
      {modal?.type === "form" && (
        <PostFormModal item={modal.item} isSuperAdmin={isSuperAdmin} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />
      )}
      {modal?.type === "reject" && (
        <RejectModal item={modal.item} onClose={() => setModal(null)} onDone={() => { setModal(null); load(); }} />
      )}
    </>
  );
}

