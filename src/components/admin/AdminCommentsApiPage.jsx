import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useLang } from "../../context/LanguageContext";
import {
  deleteAdminComment,
  getAdminComments,
  updateAdminCommentStatus,
} from "../../services/adminService";

function fmtDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("vi-VN");
}

export default function AdminCommentsApiPage() {
  const { accessToken } = useAuth();
  const { t } = useLang();
  const [tab, setTab] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [rejectModal, setRejectModal] = useState({ open: false, commentId: null, reason: "" });

  const statusLabelMap = {
    pending: t("adminComments.status.pending"),
    approved: t("adminComments.status.approved"),
    rejected: t("adminComments.status.rejected"),
    hidden: t("adminComments.status.hidden"),
    deleted: t("adminComments.status.deleted"),
  };

  async function loadData() {
    if (!accessToken) return;
    setLoading(true);
    setError("");
    try {
      const status = tab === "accepted" ? "approved" : tab;
      const data = await getAdminComments(accessToken, { page: 0, size: 100, status });
      setItems(Array.isArray(data?.content) ? data.content : []);
    } catch (e) {
      setError(e?.message || t("adminComments.errors.fetchComments"));
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, tab]);

  async function setCommentStatus(id, nextStatus) {
    if (!accessToken) return;
    if (!window.confirm(`Xác nhận đổi trạng thái bình luận sang "${statusLabelMap[nextStatus] || nextStatus}"?`)) return;
    try {
      await updateAdminCommentStatus(accessToken, id, nextStatus);
      await loadData();
    } catch (e) {
      setError(e?.message || t("adminComments.errors.updateComment"));
    }
  }

  async function submitReject() {
    if (!accessToken || !rejectModal.commentId) return;
    const reason = rejectModal.reason.trim();
    if (!reason) return;
    if (!window.confirm("Xác nhận từ chối bình luận này?")) return;
    try {
      await updateAdminCommentStatus(accessToken, rejectModal.commentId, "rejected", reason);
      setRejectModal({ open: false, commentId: null, reason: "" });
      await loadData();
    } catch (e) {
      setError(e?.message || t("adminComments.errors.updateComment"));
    }
  }

  async function removeComment(id) {
    if (!accessToken) return;
    if (!window.confirm("Xác nhận xóa bình luận này?")) return;
    try {
      await deleteAdminComment(accessToken, id);
      await loadData();
    } catch (e) {
      setError(e?.message || t("adminComments.errors.deleteComment"));
    }
  }

  const filteredItems = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    const base = !kw
      ? items
      : items.filter((c) => {
      const text = `${c.authorUsername || ""} ${c.postTitle || ""} ${c.content || ""}`.toLowerCase();
      return text.includes(kw);
    });

    return [...base].sort((a, b) => {
      const aUpdated = new Date(a?.updatedAt || 0).getTime();
      const bUpdated = new Date(b?.updatedAt || 0).getTime();
      if (aUpdated !== bUpdated) return bUpdated - aUpdated;
      const aCreated = new Date(a?.createdAt || 0).getTime();
      const bCreated = new Date(b?.createdAt || 0).getTime();
      return bCreated - aCreated;
    });
  }, [items, keyword]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {[
          { id: "accepted", label: t("adminComments.tabs.accepted") },
          { id: "pending", label: t("adminComments.tabs.pending") },
          { id: "rejected", label: t("adminComments.tabs.rejected") },
          { id: "hidden", label: t("adminComments.tabs.hidden") },
        ].map((tabItem) => (
          <button
            key={tabItem.id}
            onClick={() => setTab(tabItem.id)}
            className={`px-3 py-1 rounded-lg text-xs border ${
              tab === tabItem.id
                ? "border-violet-500/40 text-violet-300"
                : "border-[var(--bd-normal)] text-[var(--text-4)]"
            }`}
          >
            {tabItem.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-3">
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder={t("adminComments.filters.search")}
          className="w-full rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-2)]"
        />
      </div>

      {error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-xs px-3 py-2">
          {error}
        </div>
      ) : null}

      <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--bd-subtle)] text-sm font-semibold text-[var(--text-2)]">
          {tab === "accepted"
            ? t("adminComments.sections.accepted")
            : tab === "rejected"
              ? t("adminComments.sections.rejected")
              : tab === "hidden"
                ? t("adminComments.sections.hidden")
                : t("adminComments.sections.pending")}
          <span className="ml-2 text-xs font-normal text-[var(--text-5)]">({filteredItems.length})</span>
        </div>

        <div className="divide-y divide-[var(--bd-subtle)]">
          {loading ? (
            <div className="px-4 py-10 text-center text-[var(--text-5)]">{t("adminComments.states.loading")}</div>
          ) : filteredItems.length === 0 ? (
            <div className="px-4 py-10 text-center text-[var(--text-5)]">{t("adminComments.states.empty")}</div>
          ) : (
            filteredItems.map((c) => (
              <div key={c.id} className="px-4 py-3 flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-[var(--text-4)]">
                    {c.authorUsername || "-"} · {c.postTitle || "-"} · {fmtDate(c.updatedAt || c.createdAt)}
                  </p>
                  <p className="text-sm text-[var(--text-1)] mt-1 break-words">{c.content}</p>
                  <p className="text-xs text-[var(--text-5)] mt-2">{statusLabelMap[c.status] || c.status}</p>
                  {c.moderationReason ? (
                    <p className="text-xs text-yellow-300/90 mt-1">
                      {t("adminComments.labels.reason")}: {c.moderationReason}
                    </p>
                  ) : null}
                </div>

                {tab === "pending" ? (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCommentStatus(c.id, "approved")}
                      className="px-2 py-1 rounded text-xs border border-emerald-500/40 text-emerald-300"
                    >
                      {t("adminComments.actions.approve")}
                    </button>
                    <button
                      onClick={() => setRejectModal({ open: true, commentId: c.id, reason: "" })}
                      className="px-2 py-1 rounded text-xs border border-yellow-500/40 text-yellow-300"
                    >
                      {t("adminComments.actions.reject")}
                    </button>
                    <button
                      onClick={() => setCommentStatus(c.id, "hidden")}
                      className="px-2 py-1 rounded text-xs border border-zinc-500/40 text-zinc-300"
                    >
                      {t("adminComments.actions.hide")}
                    </button>
                    <button
                      onClick={() => removeComment(c.id)}
                      className="px-2 py-1 rounded text-xs border border-red-500/40 text-red-300"
                    >
                      {t("adminComments.actions.delete")}
                    </button>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
      </div>

      {rejectModal.open ? (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--bd-subtle)] flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--text-1)]">{t("adminComments.rejectModal.title")}</p>
              <button
                onClick={() => setRejectModal({ open: false, commentId: null, reason: "" })}
                className="px-2 py-1 text-xs rounded border border-[var(--bd-normal)] text-[var(--text-4)]"
              >
                X
              </button>
            </div>
            <div className="p-4 space-y-2">
              <label className="text-xs text-[var(--text-4)]">{t("adminComments.rejectModal.label")}</label>
              <textarea
                value={rejectModal.reason}
                onChange={(e) => setRejectModal((p) => ({ ...p, reason: e.target.value }))}
                placeholder={t("adminComments.rejectModal.placeholder")}
                className="w-full min-h-[110px] rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-2)] outline-none"
              />
            </div>
            <div className="px-4 py-3 border-t border-[var(--bd-subtle)] flex items-center justify-end gap-2">
              <button
                onClick={() => setRejectModal({ open: false, commentId: null, reason: "" })}
                className="px-3 py-1.5 rounded-lg text-xs border border-[var(--bd-normal)] text-[var(--text-3)]"
              >
                {t("adminComments.rejectModal.cancel")}
              </button>
              <button
                onClick={submitReject}
                disabled={!rejectModal.reason.trim()}
                className="px-3 py-1.5 rounded-lg text-xs border border-yellow-500/40 text-yellow-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t("adminComments.rejectModal.confirm")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
