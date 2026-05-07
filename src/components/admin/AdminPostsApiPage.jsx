import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useLang } from "../../context/LanguageContext";
import {
  getManagementPostPreview,
  getManagementPostsByStatus,
  moderateManagementPost,
} from "../../services/adminService";

const IconX = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.6}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

function fmtDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("vi-VN");
}

function fmtModerationSource(method, reviewerUsername, t) {
  const m = String(method || "").toLowerCase();
  if (m === "ai") return t("adminPosts.moderation.auto");
  if (reviewerUsername) return t("adminPosts.moderation.manualWithUser").replace("{user}", reviewerUsername);
  return t("adminPosts.moderation.manual");
}

export default function AdminPostsApiPage() {
  const { accessToken } = useAuth();
  const { t } = useLang();
  const [tab, setTab] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [filters, setFilters] = useState({
    keyword: "",
    author: "",
    category: "",
    fromDate: "",
    toDate: "",
  });
  const loadMoreRef = useRef(null);

  async function loadData(page = 1, append = false) {
    if (!accessToken) return;
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError("");
    try {
      const data = await getManagementPostsByStatus(accessToken, {
        status: tab === "accepted" ? "approved" : tab,
        pageNumber: page,
        pageSize: 20,
      });
      const nextItems = Array.isArray(data?.content) ? data.content : [];
      setHasNext(Boolean(data?.hasNext));
      setPageNumber(page);
      setItems((prev) => {
        if (!append) return nextItems;
        const seen = new Set(prev.map((x) => x.id));
        const merged = [...prev];
        nextItems.forEach((x) => {
          if (!seen.has(x.id)) merged.push(x);
        });
        return merged;
      });
    } catch (e) {
      setError(e?.message || t("adminPosts.errors.fetchPosts"));
      if (!append) setItems([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    setItems([]);
    setPageNumber(1);
    setHasNext(false);
    loadData(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, tab]);

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (!first?.isIntersecting) return;
        if (loading || loadingMore || !hasNext) return;
        loadData(pageNumber + 1, true);
      },
      { root: null, rootMargin: "120px", threshold: 0.01 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNext, loading, loadingMore, pageNumber]);

  async function handleModerate(id, decision) {
    if (!accessToken) return;
    if (!window.confirm(`Xác nhận thao tác "${decision}" cho bài viết này?`)) return;
    const reason =
      decision === "rejected" || decision === "request_changes"
        ? window.prompt(t("adminPosts.reasonPrompt")) || t("adminPosts.reasonDefault")
        : null;
    try {
      await moderateManagementPost(accessToken, id, { decision, reason });
      await loadData(1, false);
    } catch (e) {
      setError(e?.message || t("adminPosts.errors.moderatePost"));
    }
  }

  async function openPreview(postId) {
    if (!accessToken || !postId) return;
    setPreviewLoading(true);
    try {
      const data = await getManagementPostPreview(accessToken, postId);
      setPreview(data);
    } catch (e) {
      setError(e?.message || t("adminPosts.errors.loadPreview"));
    } finally {
      setPreviewLoading(false);
    }
  }

  const filteredItems = useMemo(() => {
    const kw = filters.keyword.trim().toLowerCase();
    const author = filters.author.trim().toLowerCase();
    const category = filters.category.trim().toLowerCase();

    const fromTs = filters.fromDate ? new Date(`${filters.fromDate}T00:00:00`).getTime() : null;
    const toTs = filters.toDate ? new Date(`${filters.toDate}T23:59:59`).getTime() : null;

    return items.filter((p) => {
      const text = `${p.title || ""} ${p.summary || ""} ${p.aiSummary || ""}`.toLowerCase();
      if (kw && !text.includes(kw)) return false;
      if (author && !String(p.authorUsername || "").toLowerCase().includes(author)) return false;
      if (category && !String(p.categoryName || "").toLowerCase().includes(category)) return false;

      if (fromTs || toTs) {
        const updatedTs = p.updatedAt ? new Date(p.updatedAt).getTime() : null;
        if (!updatedTs || Number.isNaN(updatedTs)) return false;
        if (fromTs && updatedTs < fromTs) return false;
        if (toTs && updatedTs > toTs) return false;
      }

      return true;
    });
  }, [items, filters]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {[
          { id: "accepted", label: t("adminPosts.tabs.accepted") },
          { id: "pending", label: t("adminPosts.tabs.pending") },
          { id: "rejected", label: t("adminPosts.tabs.rejected") },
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
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-5">
          <input
            value={filters.keyword}
            onChange={(e) => setFilters((p) => ({ ...p, keyword: e.target.value }))}
            placeholder={t("adminPosts.filters.search")}
            className="rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-2)]"
          />
          <input
            value={filters.author}
            onChange={(e) => setFilters((p) => ({ ...p, author: e.target.value }))}
            placeholder={t("adminPosts.filters.author")}
            className="rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-2)]"
          />
          <input
            value={filters.category}
            onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
            placeholder={t("adminPosts.filters.category")}
            className="rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-2)]"
          />
          <input
            type="date"
            value={filters.fromDate}
            onChange={(e) => setFilters((p) => ({ ...p, fromDate: e.target.value }))}
            className="rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-2)]"
          />
          <input
            type="date"
            value={filters.toDate}
            onChange={(e) => setFilters((p) => ({ ...p, toDate: e.target.value }))}
            className="rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-2)]"
          />
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-xs px-3 py-2">{error}</div>}
      <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--bd-subtle)] text-sm font-semibold text-[var(--text-2)]">
          {tab === "accepted"
            ? t("adminPosts.sections.accepted")
            : tab === "rejected"
              ? t("adminPosts.sections.rejected")
              : t("adminPosts.sections.pending")}
          <span className="ml-2 text-xs font-normal text-[var(--text-5)]">({filteredItems.length})</span>
        </div>
        <div className="divide-y divide-[var(--bd-subtle)]">
          {loading ? (
            <div className="px-4 py-10 text-center text-[var(--text-5)]">{t("adminPosts.states.loading")}</div>
          ) : filteredItems.length === 0 ? (
            <div className="px-4 py-10 text-center text-[var(--text-5)]">{t("adminPosts.states.empty")}</div>
          ) : (
            filteredItems.map((p) => (
              <div key={p.id} className="px-4 py-3 flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <button
                    onClick={() => openPreview(p.id)}
                    className="text-sm font-semibold text-[var(--text-1)] hover:text-violet-300 text-left"
                  >
                    {p.title}
                  </button>
                  <p className="text-xs text-[var(--text-4)] mt-1">
                    {p.authorUsername} · {p.categoryName || "-"} · {t("adminPosts.labels.updated")}: {fmtDate(p.updatedAt)}
                  </p>
                  <p className="text-xs text-[var(--text-5)] mt-1 line-clamp-2">{p.summary || p.aiSummary || ""}</p>
                  {(p.reviewerUsername || p.moderationReason || p.moderationDecision) && (
                    <div className="mt-2 rounded-lg border border-[var(--bd-subtle)] bg-[var(--bg-secondary)] px-2.5 py-2">
                      <p className="text-[11px] text-[var(--text-4)]">
                        {t("adminPosts.labels.decision")}: <span className="text-[var(--text-2)]">{p.moderationDecision || "-"}</span>
                        {" | "}{t("adminPosts.labels.source")}: <span className="text-[var(--text-2)]">{fmtModerationSource(p.moderationMethod, p.reviewerUsername, t)}</span>
                        {" | "}{t("adminPosts.labels.at")}: <span className="text-[var(--text-2)]">{fmtDate(p.moderatedAt)}</span>
                      </p>
                      {p.moderationReason ? (
                        <p className="mt-1 text-[11px] text-[var(--text-3)]">{t("adminPosts.labels.reason")}: {p.moderationReason}</p>
                      ) : null}
                    </div>
                  )}
                </div>
                {tab === "pending" ? (
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleModerate(p.id, "approved")} className="px-2 py-1 rounded text-xs border border-emerald-500/40 text-emerald-300">{t("adminPosts.actions.approve")}</button>
                    <button onClick={() => handleModerate(p.id, "request_changes")} className="px-2 py-1 rounded text-xs border border-yellow-500/40 text-yellow-300">{t("adminPosts.actions.requestChanges")}</button>
                    <button onClick={() => handleModerate(p.id, "rejected")} className="px-2 py-1 rounded text-xs border border-red-500/40 text-red-300">{t("adminPosts.actions.reject")}</button>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
        {!loading && (
          <div
            ref={loadMoreRef}
            className="px-4 py-3 text-center text-xs text-[var(--text-5)] border-t border-[var(--bd-subtle)]"
          >
            {loadingMore
              ? t("adminPosts.states.loadingMore")
              : hasNext
                ? t("adminPosts.states.scrollMore")
                : t("adminPosts.states.noMore")}
          </div>
        )}
      </div>

      {(previewLoading || preview) && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-auto rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)]">
            <div className="sticky top-0 z-10 px-4 py-3 border-b border-[var(--bd-subtle)] bg-[var(--bg-card)] flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--text-1)]">
                {preview?.title || t("adminPosts.preview.title")}
              </p>
              <button
                onClick={() => setPreview(null)}
                className="rounded-md border border-[var(--bd-normal)] p-1 text-[var(--text-4)]"
                aria-label="Close"
              >
                <IconX />
              </button>
            </div>
            <div className="p-4 space-y-4">
              {previewLoading ? (
                <p className="text-sm text-[var(--text-5)]">{t("adminPosts.preview.loading")}</p>
              ) : (
                <>
                  {preview?.thumbnailUrl ? (
                    <img
                      src={preview.thumbnailUrl}
                      alt={preview.title}
                      className="w-full max-h-[320px] object-cover rounded-xl border border-[var(--bd-normal)]"
                    />
                  ) : null}
                  <div className="text-xs text-[var(--text-4)]">
                    {preview?.authorUsername || "-"} · {preview?.categoryName || "-"} · {preview?.status || "-"}
                  </div>
                  <div className="grid grid-cols-1 gap-1 rounded-lg border border-[var(--bd-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-4)]">
                    <p>{t("adminPosts.labels.decision")}: <span className="text-[var(--text-2)]">{preview?.moderationDecision || "-"}</span></p>
                    <p>{t("adminPosts.labels.source")}: <span className="text-[var(--text-2)]">{fmtModerationSource(preview?.moderationMethod, preview?.reviewerUsername, t)}</span></p>
                    <p>{t("adminPosts.preview.moderatedAt")}: <span className="text-[var(--text-2)]">{fmtDate(preview?.moderatedAt)}</span></p>
                    {preview?.moderationReason ? (
                      <p>{t("adminPosts.labels.reason")}: <span className="text-[var(--text-2)]">{preview.moderationReason}</span></p>
                    ) : null}
                  </div>
                  {preview?.summary ? (
                    <p className="text-sm text-[var(--text-3)]">{preview.summary}</p>
                  ) : null}
                  <div
                    className="prose prose-invert max-w-none text-[var(--text-2)]"
                    dangerouslySetInnerHTML={{ __html: preview?.content || "" }}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
