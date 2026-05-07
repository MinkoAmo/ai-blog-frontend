import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LanguageContext";
import Sidebar from "./Sidebar";
import {
  getPost,
  getMyPosts,
  getMyActivityThreads,
  getMyActivityComments,
  getMyActivitySummary,
  prefetchPostBookmarkStatus,
} from "../services/postService";
import {
  getForumThreadDetail,
  prefetchForumThreadFollowStatus,
} from "../services/forumService";

const TABS = [{ key: "articles" }, { key: "threads" }, { key: "comments" }];

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function statusClass(status) {
  const value = String(status || "").toLowerCase();
  if (value === "approved" || value === "active") {
    return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
  }
  if (value === "pending" || value === "under_review") {
    return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
  }
  if (value === "rejected") {
    return "bg-red-500/20 text-red-400 border-red-500/30";
  }
  if (value === "draft") {
    return "bg-zinc-500/20 text-zinc-400 border-zinc-500/30";
  }
  return "bg-blue-500/20 text-blue-400 border-blue-500/30";
}

function mergeUniqueBy(current, incoming, getKey) {
  const map = new Map(current.map((item) => [getKey(item), item]));
  incoming.forEach((item) => {
    map.set(getKey(item), item);
  });
  return Array.from(map.values());
}

function AuthGate() {
  const navigate = useNavigate();
  return (
    <div className="flex-1 flex items-center justify-center px-4">
      <div className="max-w-sm w-full text-center">
        <div className="w-16 h-16 rounded-2xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center mx-auto mb-6">
          <svg
            className="w-8 h-8 text-violet-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M7.5 8.25h9m-9 3h9m-9 3h5.25M6.75 3h10.5A2.25 2.25 0 0119.5 5.25v13.5A2.25 2.25 0 0117.25 21H6.75A2.25 2.25 0 014.5 18.75V5.25A2.25 2.25 0 016.75 3z"
            />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-[var(--text-1)] mb-2">
          Sign in to view your activity
        </h2>
        <p className="text-sm text-[var(--text-3)] mb-8">
          Track your articles, threads and comments in one place.
        </p>
        <div className="flex flex-col gap-3">
          <button
            onClick={() => navigate("/login")}
            className="w-full py-2.5 rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 hover:from-violet-500 hover:to-teal-400 text-white text-sm font-semibold transition-all"
          >
            Sign in
          </button>
          <button
            onClick={() => navigate("/register")}
            className="w-full py-2.5 rounded-lg border border-[var(--bd-normal)] text-[var(--text-2)] text-sm font-medium hover:bg-[var(--bg-card)] transition-colors"
          >
            Create account
          </button>
        </div>
      </div>
    </div>
  );
}

function ArticleCard({ item, onPrefetch }) {
  const canOpen = item.status === "approved";
  const Wrapper = canOpen ? Link : "div";
  const wrapperProps = canOpen ? { to: `/blog/${item.id}` } : {};
  return (
    <Wrapper
      {...wrapperProps}
      onMouseEnter={() => canOpen && onPrefetch?.(item.id)}
      onFocus={() => canOpen && onPrefetch?.(item.id)}
      className="group flex gap-4 p-4 rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--bd-strong)] transition-all duration-200"
    >
      {item.thumbnailUrl ? (
        <img
          src={item.thumbnailUrl}
          alt={item.title}
          className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover flex-shrink-0 opacity-80 group-hover:opacity-100 transition-opacity"
        />
      ) : (
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-violet-500/20 flex-shrink-0" />
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <h3 className="text-sm font-semibold text-[var(--text-1)] leading-snug line-clamp-2">
            {item.title}
          </h3>
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] border ${statusClass(item.status)}`}
          >
            {item.status}
          </span>
        </div>
        <p className="text-xs text-[var(--text-4)] line-clamp-2 leading-relaxed">
          {item.summary ?? ""}
        </p>
        <div className="flex items-center gap-3 mt-2 text-[11px] text-[var(--text-5)]">
          <span>{timeAgo(item.createdAt ?? item.publishedAt)}</span>
          <span>·</span>
          <span>♥ {item.likeCount ?? 0}</span>
          <span>💬 {item.commentCount ?? 0}</span>
          <span>👁 {item.viewCount ?? 0}</span>
        </div>
      </div>
    </Wrapper>
  );
}

function ThreadCard({ item, onPrefetch }) {
  const canOpen = String(item.status || "").toLowerCase() === "active";
  const Wrapper = canOpen ? Link : "div";
  const wrapperProps = canOpen ? { to: `/forums/${item.threadId}` } : {};
  return (
    <Wrapper
      {...wrapperProps}
      onMouseEnter={() => canOpen && onPrefetch?.(item.threadId)}
      onFocus={() => canOpen && onPrefetch?.(item.threadId)}
      className="group block p-4 rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--bd-strong)] transition-all duration-200"
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <h3 className="text-sm font-semibold text-[var(--text-1)] leading-snug line-clamp-2">
          {item.title}
        </h3>
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] border ${statusClass(item.status)}`}
        >
          {item.status}
        </span>
      </div>
      <p className="text-xs text-[var(--text-4)] line-clamp-2 leading-relaxed">
        {item.body ?? ""}
      </p>
      <div className="flex items-center gap-3 mt-2 text-[11px] text-[var(--text-5)]">
        <span>{item.tag ? `#${item.tag}` : "No tag"}</span>
        <span>·</span>
        <span>{timeAgo(item.createdAt)}</span>
        <span>·</span>
        <span>▲ {item.voteCount ?? 0}</span>
        <span>💬 {item.commentCount ?? 0}</span>
      </div>
    </Wrapper>
  );
}

function CommentCard({ item, onPostPrefetch, onThreadPrefetch }) {
  const isThread = item.type === "thread";
  const targetPath = isThread ? `/forums/${item.targetId}` : `/blog/${item.targetId}`;
  const canOpen =
    isThread
      ? String(item.targetStatus || "").toLowerCase() === "active"
      : String(item.targetStatus || "").toLowerCase() === "approved";
  const Wrapper = canOpen ? Link : "div";
  const wrapperProps = canOpen ? { to: targetPath } : {};

  return (
    <Wrapper
      {...wrapperProps}
      onMouseEnter={() =>
        canOpen &&
        (isThread
          ? onThreadPrefetch?.(item.targetId)
          : onPostPrefetch?.(item.targetId))
      }
      onFocus={() =>
        canOpen &&
        (isThread
          ? onThreadPrefetch?.(item.targetId)
          : onPostPrefetch?.(item.targetId))
      }
      className="group block p-4 rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--bd-strong)] transition-all duration-200"
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <p className="text-xs text-[var(--text-4)]">
          {isThread ? "Thread comment" : "Article comment"}
        </p>
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] border ${statusClass(item.status)}`}
        >
          {item.status}
        </span>
      </div>
      <h4 className="text-sm font-semibold text-[var(--text-1)] line-clamp-1 mb-1">
        {item.targetTitle || "Untitled"}
      </h4>
      <p className="text-xs text-[var(--text-3)] line-clamp-3">{item.content}</p>
      <p className="text-[11px] text-[var(--text-5)] mt-2">{timeAgo(item.createdAt)}</p>
    </Wrapper>
  );
}

function Skeleton() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-8 space-y-4 animate-pulse">
      {[...Array(3)].map((_, i) => (
        <div
          key={i}
          className="p-4 rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] h-28"
        />
      ))}
    </div>
  );
}

export default function Blogs() {
  const { isAuthenticated, accessToken } = useAuth();
  const navigate = useNavigate();
  const { t } = useLang();
  const [activeTab, setActiveTab] = useState("articles");
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const loadMoreRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { replace: true, state: { from: "/blogs" } });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;
    getMyActivitySummary(accessToken).then(setSummary).catch(() => {});
  }, [isAuthenticated, accessToken]);

  const fetchTab = useCallback(
    async (tab, pageNum = 0, { append = false } = {}) => {
      if (!accessToken) return;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      try {
        let data;
        if (tab === "articles") {
          data = await getMyPosts(accessToken, {
            pageNumber: pageNum + 1,
            pageSize: 10,
          });
        } else if (tab === "threads") {
          data = await getMyActivityThreads(accessToken, {
            page: pageNum,
            size: 10,
          });
        } else {
          data = await getMyActivityComments(accessToken, {
            page: pageNum,
            size: 10,
          });
        }

        const normalizedItems = data?.items ?? data?.content ?? [];
        const keyOf =
          tab === "articles"
            ? (item) => String(item.id)
            : tab === "threads"
              ? (item) => String(item.threadId)
              : (item) => `${item.type}-${item.id}`;
        setItems((current) =>
          append
            ? mergeUniqueBy(current, normalizedItems, keyOf)
            : normalizedItems,
        );
        setPage(data?.currentPage ?? Math.max((data?.pageNumber ?? 1) - 1, 0));
        const current = data?.currentPage ?? Math.max((data?.pageNumber ?? 1) - 1, 0);
        const totalPages = data?.totalPages ?? 0;
        setHasMore(totalPages > 0 && current + 1 < totalPages);
      } catch {
        if (!append) {
          setItems([]);
        }
        setHasMore(false);
      } finally {
        if (append) {
          setLoadingMore(false);
        } else {
          setLoading(false);
        }
      }
    },
    [accessToken],
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchTab(activeTab, 0);
  }, [isAuthenticated, activeTab, fetchTab]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (
      !sentinel ||
      !isAuthenticated ||
      loading ||
      loadingMore ||
      !hasMore
    ) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        fetchTab(activeTab, page + 1, { append: true });
      },
      { rootMargin: "320px 0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isAuthenticated, loading, loadingMore, hasMore, activeTab, page, fetchTab]);

  const handlePostPrefetch = useCallback(
    (postId) => {
      if (!postId) return;
      getPost(postId).catch(() => {});
      prefetchPostBookmarkStatus(postId, accessToken).catch(() => {});
    },
    [accessToken],
  );

  const handleThreadPrefetch = useCallback(
    (threadId) => {
      if (!threadId) return;
      getForumThreadDetail(threadId).catch(() => {});
      prefetchForumThreadFollowStatus(threadId, accessToken).catch(() => {});
    },
    [accessToken],
  );

  const counts = {
    articles: summary?.articles ?? "",
    threads: summary?.threads ?? "",
    comments: summary?.comments ?? "",
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)] transition-colors duration-300">
      <div className="blob blob1" />
      <div className="blob blob2" />
      <div className="blob blob3" />

      <Sidebar active="/blogs" />

      <main
        className="min-h-screen"
        style={{ marginLeft: "var(--sidebar-width, 220px)" }}
      >
        <div className="sticky top-0 z-10 border-b border-[var(--bd-subtle)] bg-[var(--bg-topbar)] backdrop-blur-xl">
          <div className="flex items-center justify-between px-8 py-4">
            <div>
              <h1 className="text-base font-semibold text-[var(--text-1)]">
                {t("activityPage.title")}
              </h1>
              <p className="text-xs text-[var(--text-4)] mt-0.5">
                {t("activityPage.subtitle")}
              </p>
            </div>
          </div>

          {isAuthenticated && (
            <div className="flex gap-1 px-8 pb-3">
              {TABS.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      active
                        ? "bg-violet-500/15 text-violet-400 border border-violet-500/30"
                        : "text-[var(--text-4)] hover:text-[var(--text-2)] hover:bg-[var(--bg-card)] border border-transparent"
                    }`}
                  >
                    {tab.key === "articles"
                      ? t("activityPage.tabArticles")
                      : tab.key === "threads"
                        ? t("activityPage.tabThreads")
                        : t("activityPage.tabComments")}
                    {counts[tab.key] !== "" && (
                      <span
                        className={`ml-0.5 px-1.5 py-0 rounded-full text-[10px] ${
                          active
                            ? "bg-violet-500/20 text-violet-400"
                            : "bg-[var(--bg-card)] text-[var(--text-5)]"
                        }`}
                      >
                        {counts[tab.key]}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {!isAuthenticated ? null : loading ? (
          <Skeleton />
        ) : (
          <div className="max-w-3xl mx-auto px-6 py-8">
            {items.length === 0 ? (
              <div className="text-center text-[var(--text-4)] py-20">
                {t("activityPage.noData")}
              </div>
            ) : (
              <div className="space-y-3">
                {activeTab === "articles" &&
                  items.map((item) => (
                    <ArticleCard
                      key={item.id}
                      item={item}
                      onPrefetch={handlePostPrefetch}
                    />
                  ))}
                {activeTab === "threads" &&
                  items.map((item) => (
                    <ThreadCard
                      key={item.threadId}
                      item={item}
                      onPrefetch={handleThreadPrefetch}
                    />
                  ))}
                {activeTab === "comments" &&
                  items.map((item) => (
                    <CommentCard
                      key={`${item.type}-${item.id}`}
                      item={item}
                      onPostPrefetch={handlePostPrefetch}
                      onThreadPrefetch={handleThreadPrefetch}
                    />
                  ))}
              </div>
            )}

            {(hasMore || loadingMore) && (
              <div className="pt-6">
                <div ref={loadMoreRef} className="h-2" />
                {loadingMore && (
                  <p className="text-center text-sm text-[var(--text-5)]">
                    {t("activityPage.loadingMore")}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

