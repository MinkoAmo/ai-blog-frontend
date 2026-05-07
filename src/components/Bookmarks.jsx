import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LanguageContext";
import Sidebar from "./Sidebar";
import {
  getPost,
  getMyBookmarks,
  getMyFollowedThreads,
  getMyBookmarkedTags,
  getMyFollowingSummary,
  prefetchPostBookmarkStatus,
} from "../services/postService";
import {
  getForumThreadDetail,
  prefetchForumThreadFollowStatus,
} from "../services/forumService";

// ── Helpers ───────────────────────────────────────────────────────────────────
const GRADIENTS = [
  "from-violet-600 to-indigo-500",
  "from-teal-500 to-cyan-400",
  "from-rose-500 to-pink-400",
  "from-orange-500 to-amber-400",
  "from-emerald-500 to-green-400",
  "from-blue-500 to-sky-400",
  "from-fuchsia-600 to-purple-500",
  "from-red-500 to-orange-400",
];
function getGradient(str = "") {
  let hash = 0;
  for (let i = 0; i < str.length; i++)
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
}
function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function mergeUniqueBy(current, incoming, getKey) {
  const map = new Map(current.map((item) => [getKey(item), item]));
  incoming.forEach((item) => {
    map.set(getKey(item), item);
  });
  return Array.from(map.values());
}

// ── Auth gate ─────────────────────────────────────────────────────────────────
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
              d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
            />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-[var(--text-1)] mb-2">
          Sign in to view your bookmarks
        </h2>
        <p className="text-sm text-[var(--text-3)] mb-8">
          Save posts you love and come back to them anytime.
        </p>
        <div className="flex flex-col gap-3">
          <button
            onClick={() => navigate("/login")}
            className="w-full py-2.5 rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 hover:from-violet-500 hover:to-teal-400 text-white text-sm font-semibold transition-all shadow-lg shadow-violet-900/30"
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

// ── Bookmark card (Article) ──────────────────────────────────────────────────
function BookmarkCard({ item, onPrefetch }) {
  const gradient = getGradient(item.postId ?? "");
  return (
    <Link
      to={`/blog/${item.postId}`}
      onMouseEnter={() => onPrefetch?.(item.postId)}
      onFocus={() => onPrefetch?.(item.postId)}
      className="group flex gap-4 p-4 rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--bd-strong)] transition-all duration-200"
    >
      {item.thumbnailUrl ? (
        <img
          src={item.thumbnailUrl}
          alt={item.title}
          className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover flex-shrink-0 opacity-80 group-hover:opacity-100 transition-opacity"
        />
      ) : (
        <div
          className={`w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-gradient-to-br ${gradient} flex-shrink-0 opacity-70 group-hover:opacity-100 transition-opacity flex items-center justify-center`}
        >
          <svg
            className="w-8 h-8 text-white/40"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
            />
          </svg>
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-1)] group-hover:text-teal-400 leading-snug line-clamp-2 mb-1.5 transition-colors">
            {item.title}
          </h3>
          <p className="text-xs text-[var(--text-4)] line-clamp-2 leading-relaxed">
            {item.summary ?? ""}
          </p>
        </div>
        <div className="flex items-center gap-3 mt-2 text-[11px] text-[var(--text-5)]">
          <span className="font-medium text-[var(--text-3)]">
            {item.authorName || "Unknown"}
          </span>
          <span>·</span>
          <span>{timeAgo(item.createdAt)}</span>
          {(item.likeCount > 0 || item.commentCount > 0) && (
            <>
              <span>·</span>
              <span className="flex items-center gap-2">
                {item.likeCount > 0 && (
                  <span className="flex items-center gap-0.5">
                    ♥ {item.likeCount}
                  </span>
                )}
                {item.commentCount > 0 && (
                  <span className="flex items-center gap-0.5">
                    💬 {item.commentCount}
                  </span>
                )}
              </span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}

// ── Thread card ───────────────────────────────────────────────────────────────
function ThreadCard({ item, onPrefetch }) {
  const gradient = getGradient(item.threadId ?? "");
  return (
    <Link
      to={`/forums/${item.threadId}`}
      onMouseEnter={() => onPrefetch?.(item.threadId)}
      onFocus={() => onPrefetch?.(item.threadId)}
      className="group block p-4 rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--bd-strong)] transition-all duration-200"
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex-shrink-0 flex items-center justify-center`}
        >
          <svg
            className="w-5 h-5 text-white/60"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-[var(--text-1)] group-hover:text-teal-400 leading-snug line-clamp-2 mb-1 transition-colors">
            {item.title}
          </h3>
          <div className="flex items-center gap-3 mt-2 text-[11px] text-[var(--text-5)]">
            <span className="font-medium text-[var(--text-3)]">
              {item.authorName || "Unknown"}
            </span>
            <span>·</span>
            <span>{timeAgo(item.createdAt)}</span>
            {(item.voteCount > 0 || item.commentCount > 0) && (
              <>
                <span>·</span>
                <span className="flex items-center gap-2">
                  {item.voteCount > 0 && (
                    <span className="flex items-center gap-0.5">
                      ▲ {item.voteCount}
                    </span>
                  )}
                  {item.commentCount > 0 && (
                    <span className="flex items-center gap-0.5">
                      💬 {item.commentCount}
                    </span>
                  )}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

// ── Tag card ──────────────────────────────────────────────────────────────────
function TagCard({ item }) {
  return (
    <Link
      to={`/tags/${encodeURIComponent(item.slug)}`}
      state={{ bookmarked: true }}
      className="group flex items-center gap-3 p-4 rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--bd-strong)] transition-all duration-200"
    >
      <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/25 flex items-center justify-center flex-shrink-0">
        <svg
          className="w-5 h-5 text-teal-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 6h.008v.008H6V6z"
          />
        </svg>
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-semibold text-[var(--text-1)] group-hover:text-teal-400 transition-colors">
          #{item.name}
        </h3>
        <p className="text-xs text-[var(--text-4)] mt-0.5">
          {item.usageCount} posts · Saved {timeAgo(item.followedAt)}
        </p>
      </div>
      <svg
        className="w-4 h-4 text-[var(--text-5)] group-hover:text-teal-400 transition-colors flex-shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </Link>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────
function EmptyState({ icon, title, description, actionLabel, onAction }) {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-20 h-20 rounded-full bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-6">
        {icon}
      </div>
      <p className="text-lg font-bold text-[var(--text-1)] mb-2">{title}</p>
      <p className="text-sm text-[var(--text-3)] mb-8 max-w-xs">
        {description}
      </p>
      <button
        onClick={onAction ?? (() => navigate("/"))}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 hover:from-violet-500 hover:to-teal-400 text-white text-sm font-semibold transition-all shadow-lg shadow-violet-900/30"
      >
        {actionLabel}
      </button>
    </div>
  );
}

// ── Loading skeleton ──────────────────────────────────────────────────────────
function Skeleton() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-8 space-y-4 animate-pulse">
      {[...Array(3)].map((_, i) => (
        <div
          key={i}
          className="flex gap-4 p-4 rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)]"
        >
          <div className="w-24 h-24 rounded-xl bg-[var(--bd-normal)] opacity-30" />
          <div className="flex-1 space-y-3">
            <div className="h-3 bg-[var(--bd-normal)] rounded w-1/3 opacity-30" />
            <div className="h-3.5 bg-[var(--bd-normal)] rounded w-full opacity-30" />
            <div className="h-3 bg-[var(--bd-normal)] rounded w-2/3 opacity-30" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Tab config ────────────────────────────────────────────────────────────────
const TABS = [
  {
    key: "articles",
    label: "bookmarksPage.tabArticles",
    icon: (
      <svg
        className="w-4 h-4"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.5}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
        />
      </svg>
    ),
  },
  {
    key: "threads",
    label: "bookmarksPage.tabThreads",
    icon: (
      <svg
        className="w-4 h-4"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.5}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
        />
      </svg>
    ),
  },
  {
    key: "tags",
    label: "bookmarksPage.tabTags",
    icon: (
      <svg
        className="w-4 h-4"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.5}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z"
        />
      </svg>
    ),
  },
];

// ── Main component ────────────────────────────────────────────────────────────
export default function Bookmarks() {
  const { isAuthenticated, accessToken } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("articles");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [summary, setSummary] = useState(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const loadMoreRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { replace: true, state: { from: "/bookmarks" } });
    }
  }, [isAuthenticated, navigate]);

  // Fetch summary counts
  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;
    getMyFollowingSummary(accessToken)
      .then(setSummary)
      .catch(() => {});
  }, [isAuthenticated, accessToken]);

  // Fetch tab data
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
        switch (tab) {
          case "articles":
            data = await getMyBookmarks(accessToken, {
              page: pageNum,
              size: 10,
            });
            break;
          case "threads":
            data = await getMyFollowedThreads(accessToken, {
              page: pageNum,
              size: 10,
            });
            break;
          case "tags":
            data = await getMyBookmarkedTags(accessToken, {
              page: pageNum,
              size: 10,
            });
            break;
        }
        const incomingItems = data?.items ?? [];
        const keyOf =
          tab === "articles"
            ? (item) => String(item.postId)
            : tab === "threads"
              ? (item) => String(item.threadId)
              : (item) => String(item.tagId);
        setItems((current) =>
          append
            ? mergeUniqueBy(current, incomingItems, keyOf)
            : incomingItems,
        );
        setHasMore(data ? data.currentPage + 1 < data.totalPages : false);
        setPage(data?.currentPage ?? 0);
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

  const getCount = (key) => {
    if (!summary) return "";
    const map = {
      articles: summary.bookmarkedPosts,
      threads: summary.followedThreads,
      tags: summary.followedTags,
    };
    const v = map[key];
    return v != null ? v : "";
  };

  const emptyProps = {
    articles: {
      title: t("bookmarksPage.noBookmarksTitle"),
      description: t("bookmarksPage.noBookmarksDesc"),
      actionLabel: t("bookmarksPage.explorePosts"),
      icon: (
        <svg
          className="w-9 h-9 text-violet-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
          />
        </svg>
      ),
    },
    threads: {
      title: t("bookmarksPage.noThreadsTitle"),
      description: t("bookmarksPage.noThreadsDesc"),
      actionLabel: t("bookmarksPage.browseForum"),
      icon: (
        <svg
          className="w-9 h-9 text-violet-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
          />
        </svg>
      ),
    },
    tags: {
      title: t("bookmarksPage.noTagsTitle"),
      description: t("bookmarksPage.noTagsDesc"),
      actionLabel: t("bookmarksPage.exploreTags"),
      icon: (
        <svg
          className="w-9 h-9 text-violet-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z"
          />
        </svg>
      ),
    },
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)] transition-colors duration-300">
      {/* Blobs */}
      <div className="blob blob1" />
      <div className="blob blob2" />
      <div className="blob blob3" />

      <Sidebar active="/bookmarks" />

      <main
        className="min-h-screen"
        style={{ marginLeft: "var(--sidebar-width, 220px)" }}
      >
        {/* ── Sticky top bar ── */}
        <div className="sticky top-0 z-10 border-b border-[var(--bd-subtle)] bg-[var(--bg-topbar)] backdrop-blur-xl">
          <div className="flex items-center justify-between px-8 py-4">
            <div>
              <h1 className="text-base font-semibold text-[var(--text-1)] flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-md bg-violet-500/20 flex items-center justify-center text-violet-400">
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
                    />
                  </svg>
                </span>
                {t("bookmarksPage.title")}
              </h1>
              <p className="text-xs text-[var(--text-4)] mt-0.5 ml-[38px]">
                {t("bookmarksPage.subtitle")}
              </p>
            </div>
          </div>

          {/* ── Tabs ── */}
          {isAuthenticated && (
            <div className="flex gap-1 px-8 pb-3">
              {TABS.map((tab) => {
                const active = activeTab === tab.key;
                const count = getCount(tab.key);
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
                    {tab.icon}
                    {t(tab.label)}
                    {count !== "" && (
                      <span
                        className={`ml-0.5 px-1.5 py-0 rounded-full text-[10px] ${
                          active
                            ? "bg-violet-500/20 text-violet-400"
                            : "bg-[var(--bg-card)] text-[var(--text-5)]"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Content */}
        {!isAuthenticated ? null : loading ? (
          <Skeleton />
        ) : items.length === 0 ? (
          <div className="max-w-3xl mx-auto px-6 py-8">
            <EmptyState
              {...emptyProps[activeTab]}
              onAction={() => navigate("/")}
            />
          </div>
        ) : (
          <div className="max-w-3xl mx-auto px-6 py-8">
            <div className="space-y-3">
              {activeTab === "articles" &&
                items.map((item) => (
                  <BookmarkCard
                    key={item.postId}
                    item={item}
                    onPrefetch={handlePostPrefetch}
                  />
                ))}
              {activeTab === "threads" &&
                items.map((item, index) => (
                  <ThreadCard
                    key={`${item.threadId ?? item.id ?? item.title ?? "thread"}-${item.followedAt ?? item.createdAt ?? index}`}
                    item={item}
                    onPrefetch={handleThreadPrefetch}
                  />
                ))}
              {activeTab === "tags" &&
                items.map((item) => <TagCard key={item.tagId} item={item} />)}
            </div>

            {(hasMore || loadingMore) && (
              <div className="pt-6">
                <div ref={loadMoreRef} className="h-2" />
                {loadingMore && (
                  <p className="text-center text-sm text-[var(--text-5)]">
                    {t("bookmarksPage.loadingMore")}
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

