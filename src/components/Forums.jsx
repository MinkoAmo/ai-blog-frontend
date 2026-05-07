import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLang } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import Sidebar from "./Sidebar";
import { getForumThreads } from "../services/forumService";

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

const FILTERS = ["Recent", "This Week", "This Month", "All Time"];
const MAIN_PAGE_SIZE = 10;
const SIDEBAR_PAGE_SIZE = 5;

function mergeThreadsById(current, incoming) {
  const map = new Map(current.map((item) => [String(item.id), item]));
  incoming.forEach((item) => {
    map.set(String(item.id), item);
  });
  return Array.from(map.values());
}

function getGradient(str = "") {
  let hash = 0;
  for (let index = 0; index < str.length; index += 1) {
    hash = str.charCodeAt(index) + ((hash << 5) - hash);
  }
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
}

function getInitials(value = "") {
  const parts = value.trim().split(/[\s_.-]+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[1][0]).toUpperCase()
    : value.slice(0, 2).toUpperCase();
}

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function getDaysAgo(dateStr) {
  if (!dateStr) return 999;
  const diff = Date.now() - new Date(dateStr).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function normalizeThread(raw) {
  return {
    id: raw.id,
    author: raw.authorUsername || "unknown",
    authorAvatarUrl: raw.authorAvatarUrl || null,
    time: timeAgo(raw.createdAt),
    title: raw.title,
    summary: raw.summary || "",
    votes: raw.voteCount || 0,
    comments: raw.commentCount || 0,
    daysAgo: getDaysAgo(raw.createdAt),
    commenters: (raw.commenters || []).map((c) => ({
      username: c.username,
      avatarUrl: c.avatarUrl || null,
    })),
    createdAt: raw.createdAt,
    voted: !!raw.voted,
    tag: raw.tag || null,
  };
}

const IcTriangle = () => (
  <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
    <path
      d="M12 4L20 18H4L12 4Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IcComment = () => (
  <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
    <path
      d="M21 15C21 15.5304 20.7893 16.0391 20.4142 16.4142C20.0391 16.7893 19.5304 17 19 17H7L3 21V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H19C19.5304 3 20.0391 3.21071 20.4142 3.58579C20.7893 3.96086 21 4.46957 21 5V15Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IcBookmark = () => (
  <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
    <path
      d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IcPen = () => (
  <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
    <path
      d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IcFlame = () => (
  <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
    <path
      d="M13.5 3C14.5 6 11 7.5 11 10a3 3 0 106 0c0-3.5-2-5.5-3.5-7Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M8.5 9.5C6.5 11 5 13 5 16a7 7 0 0014 0c0-1.8-.5-3.2-1.5-4.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IcClock = () => (
  <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
    <path
      d="M12 7v5l3 2"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

function AvatarStack({ commenters }) {
  return (
    <div className="flex -space-x-1.5">
      {commenters.slice(0, 3).map(({ username, avatarUrl }) =>
        avatarUrl ? (
          <Link
            key={username}
            to={`/author/${encodeURIComponent(username)}`}
            title={username}
            className="w-5 h-5 rounded-full ring-1 ring-[var(--bg-base)] overflow-hidden flex-shrink-0"
          >
            <img
              src={avatarUrl}
              alt={username}
              className="w-full h-full object-cover"
            />
          </Link>
        ) : (
          <Link
            key={username}
            to={`/author/${encodeURIComponent(username)}`}
            title={username}
            className={`w-5 h-5 rounded-full bg-gradient-to-br ${getGradient(username)} flex items-center justify-center text-[8px] font-bold text-white ring-1 ring-[var(--bg-base)]`}
          >
            {getInitials(username)}
          </Link>
        ),
      )}
    </div>
  );
}

function ThreadItem({ thread }) {
  const [bookmarked, setBookmarked] = useState(false);
  const [votes, setVotes] = useState(thread.votes);
  const [voted, setVoted] = useState(false);
  const visibleCommenters = thread.commenters.slice(0, 2);
  const extraCommenters = Math.max(
    thread.comments - visibleCommenters.length,
    0,
  );

  return (
    <div className="py-5 border-b border-[var(--bd-subtle)] last:border-0">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          {thread.authorAvatarUrl ? (
            <img
              src={thread.authorAvatarUrl}
              alt={thread.author}
              className="w-6 h-6 rounded-full object-cover flex-shrink-0"
            />
          ) : (
            <div
              className={`w-6 h-6 rounded-full bg-gradient-to-br ${getGradient(thread.author)} flex items-center justify-center text-[9px] font-bold text-white flex-shrink-0`}
            >
              {getInitials(thread.author)}
            </div>
          )}
          <Link
            to={`/author/${encodeURIComponent(thread.author)}`}
            className="text-xs font-medium text-[var(--text-2)] hover:text-teal-400 transition-colors"
          >
            {thread.author}
          </Link>
          <span className="text-[var(--text-5)] text-xs">·</span>
          <span className="text-xs text-[var(--text-5)]">{thread.time}</span>
        </div>

        <button
          onClick={() => setBookmarked((current) => !current)}
          className={`p-1 rounded transition-colors ${bookmarked ? "text-teal-400" : "text-[var(--text-5)] hover:text-[var(--text-2)]"}`}
        >
          <IcBookmark />
        </button>
      </div>

      <div className="flex gap-4">
        <div className="flex flex-col gap-3 items-center pt-0.5 flex-shrink-0 w-8">
          <button
            onClick={() => {
              setVoted((current) => !current);
              setVotes((current) => (voted ? current - 1 : current + 1));
            }}
            className={`flex flex-col items-center gap-0.5 ${voted ? "text-teal-400" : "text-[var(--text-5)] hover:text-[var(--text-2)]"}`}
          >
            <IcTriangle />
            <span className="text-xs font-medium">{votes}</span>
          </button>
          <div className="flex flex-col items-center gap-0.5 text-[var(--text-5)]">
            <IcComment />
            <span className="text-xs">{thread.comments}</span>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <Link
            to={`/forums/${thread.id}`}
            state={{ thread }}
            className="text-[15px] font-bold text-[var(--text-1)] leading-snug hover:text-teal-400 transition-colors line-clamp-2 block"
          >
            {thread.title}
          </Link>
          <p className="mt-1.5 text-sm text-[var(--text-4)] leading-relaxed line-clamp-2">
            {thread.summary}
          </p>

          {thread.commenters.length > 0 && (
            <div className="flex items-center gap-2 mt-2.5">
              <AvatarStack commenters={thread.commenters} />
              <div className="text-xs text-[var(--text-5)] flex items-center gap-1.5 flex-wrap">
                {visibleCommenters.map((commenter, index) => (
                  <span
                    key={commenter.username}
                    className="inline-flex items-center gap-1.5"
                  >
                    <Link
                      to={`/author/${encodeURIComponent(commenter.username)}`}
                      className="hover:text-teal-400 transition-colors"
                    >
                      {commenter.username}
                    </Link>
                    {index < visibleCommenters.length - 1 && <span>and</span>}
                  </span>
                ))}
                {extraCommenters > 0 && (
                  <span>{extraCommenters} more commented</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SidebarThreadItem({ thread, compact = false }) {
  return (
    <div className="flex gap-3 py-3 first:pt-0 last:pb-0">
      {thread.authorAvatarUrl ? (
        <img
          src={thread.authorAvatarUrl}
          alt={thread.author}
          className={`rounded-full object-cover flex-shrink-0 ${compact ? "w-8 h-8 mt-0.5" : "w-9 h-9 mt-1"}`}
        />
      ) : (
        <div
          className={`rounded-full bg-gradient-to-br ${getGradient(thread.author)} flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0 ${compact ? "w-8 h-8 mt-0.5" : "w-9 h-9 mt-1"}`}
        >
          {getInitials(thread.author)}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <Link
          to={`/forums/${thread.id}`}
          state={{ thread }}
          className={`block font-bold text-[var(--text-1)] hover:text-teal-400 transition-colors ${compact ? "text-[14px] leading-5 line-clamp-2" : "text-[15px] leading-5 line-clamp-3"}`}
        >
          {thread.title}
        </Link>

        {compact ? (
          <div className="mt-1.5 flex items-center gap-2 text-[13px] text-[var(--text-5)] flex-wrap">
            {thread.comments > 0 ? (
              <>
                <div className="flex items-center gap-1">
                  <IcComment />
                  <span>{thread.comments}</span>
                </div>
                {thread.commenters.length > 0 && (
                  <AvatarStack commenters={thread.commenters} />
                )}
              </>
            ) : null}
            <span>{thread.time}</span>
          </div>
        ) : (
          <div className="mt-2 flex items-center gap-3 text-[13px] text-[var(--text-5)] flex-wrap">
            <div className="flex items-center gap-1">
              <IcTriangle />
              <span>{thread.votes}</span>
            </div>
            <div className="flex items-center gap-1">
              <IcComment />
              <span>{thread.comments}</span>
            </div>
            {thread.commenters.length > 0 && (
              <AvatarStack commenters={thread.commenters} />
            )}
            <span>{thread.time}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function ForumSidebarCard({ icon, title, children, footer }) {
  return (
    <div className="rounded-[24px] border border-[var(--bd-normal)] bg-[var(--bg-card)] p-6 shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
      <div className="flex items-center gap-4 mb-5">
        <div className="w-12 h-12 rounded-full bg-[var(--bg-base)] border border-[var(--bd-subtle)] flex items-center justify-center text-blue-500">
          {icon}
        </div>
        <h2 className="text-[18px] font-extrabold text-[var(--text-1)]">
          {title}
        </h2>
      </div>

      <div>{children}</div>
      {footer ? <div className="mt-5">{footer}</div> : null}
    </div>
  );
}

export default function Forums() {
  useLang();
  const { isAuthenticated, user } = useAuth();
  const [activeFilter, setActiveFilter] = useState("Recent");
  const navigate = useNavigate();
  const [draft, setDraft] = useState("");

  const loadMoreRef = useRef(null);

  const [threads, setThreads] = useState([]);
  const [mainPage, setMainPage] = useState(0);
  const [mainHasMore, setMainHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [discussedThreads, setDiscussedThreads] = useState([]);
  const [discussedPage, setDiscussedPage] = useState(0);
  const [discussedHasMore, setDiscussedHasMore] = useState(true);
  const [discussedLoading, setDiscussedLoading] = useState(true);
  const [discussedLoadingMore, setDiscussedLoadingMore] = useState(false);

  const [recentThreads, setRecentThreads] = useState([]);
  const [recentPage, setRecentPage] = useState(0);
  const [recentHasMore, setRecentHasMore] = useState(true);
  const [recentLoading, setRecentLoading] = useState(true);
  const [recentLoadingMore, setRecentLoadingMore] = useState(false);

  const [error, setError] = useState("");

  const selfGradient = user
    ? getGradient(user.username)
    : "from-teal-500 to-cyan-400";
  const selfInitials = user ? getInitials(user.username) : "?";

  useEffect(() => {
    setThreads([]);
    setMainPage(0);
    setMainHasMore(true);
    setLoading(true);
    setLoadingMore(false);
    setError("");
  }, [activeFilter]);

  useEffect(() => {
    let active = true;

    async function loadThreads() {
      if (!mainHasMore && mainPage > 0) return;

      if (mainPage === 0) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const response = await getForumThreads({
          filter: activeFilter,
          page: mainPage,
          size: MAIN_PAGE_SIZE,
        });
        if (!active) return;

        const normalized = (response?.content || []).map(normalizeThread);
        const isLast =
          typeof response?.last === "boolean"
            ? response.last
            : normalized.length < MAIN_PAGE_SIZE;

        setThreads((current) =>
          mainPage === 0 ? normalized : mergeThreadsById(current, normalized),
        );
        setMainHasMore(!isLast);
      } catch (e) {
        if (!active) return;
        setError(e.message || "Failed to load forum threads.");
        if (mainPage === 0) setThreads([]);
        setMainHasMore(false);
      } finally {
        if (!active) return;
        if (mainPage === 0) {
          setLoading(false);
        } else {
          setLoadingMore(false);
        }
      }
    }

    loadThreads();
    return () => {
      active = false;
    };
  }, [activeFilter, mainPage, mainHasMore]);

  useEffect(() => {
    let active = true;

    async function loadDiscussed() {
      if (!discussedHasMore && discussedPage > 0) return;

      if (discussedPage === 0) {
        setDiscussedLoading(true);
      } else {
        setDiscussedLoadingMore(true);
      }

      try {
        const response = await getForumThreads({
          filter: "All Time",
          page: discussedPage,
          size: SIDEBAR_PAGE_SIZE,
        });
        if (!active) return;
        const normalized = (response?.content || []).map(normalizeThread);

        const isLast =
          typeof response?.last === "boolean"
            ? response.last
            : normalized.length < SIDEBAR_PAGE_SIZE;

        setDiscussedThreads((current) =>
          discussedPage === 0
            ? normalized
            : mergeThreadsById(current, normalized),
        );
        setDiscussedHasMore(!isLast);
      } catch {
        if (!active) return;
        if (discussedPage === 0) setDiscussedThreads([]);
        setDiscussedHasMore(false);
      } finally {
        if (!active) return;
        if (discussedPage === 0) {
          setDiscussedLoading(false);
        } else {
          setDiscussedLoadingMore(false);
        }
      }
    }

    loadDiscussed();
    return () => {
      active = false;
    };
  }, [discussedPage, discussedHasMore]);

  useEffect(() => {
    let active = true;

    async function loadRecentSidebar() {
      if (!recentHasMore && recentPage > 0) return;

      if (recentPage === 0) {
        setRecentLoading(true);
      } else {
        setRecentLoadingMore(true);
      }

      try {
        const response = await getForumThreads({
          filter: "Recent",
          page: recentPage,
          size: SIDEBAR_PAGE_SIZE,
        });
        if (!active) return;

        const normalized = (response?.content || []).map(normalizeThread);
        const isLast =
          typeof response?.last === "boolean"
            ? response.last
            : normalized.length < SIDEBAR_PAGE_SIZE;

        setRecentThreads((current) =>
          recentPage === 0 ? normalized : mergeThreadsById(current, normalized),
        );
        setRecentHasMore(!isLast);
      } catch {
        if (!active) return;
        if (recentPage === 0) setRecentThreads([]);
        setRecentHasMore(false);
      } finally {
        if (!active) return;
        if (recentPage === 0) {
          setRecentLoading(false);
        } else {
          setRecentLoadingMore(false);
        }
      }
    }

    loadRecentSidebar();
    return () => {
      active = false;
    };
  }, [recentPage, recentHasMore]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (
          entry.isIntersecting &&
          mainHasMore &&
          !loading &&
          !loadingMore &&
          !error
        ) {
          setMainPage((page) => page + 1);
        }
      },
      { rootMargin: "300px 0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [mainHasMore, loading, loadingMore, error]);

  const mostDiscussedThreads = useMemo(
    () =>
      [...discussedThreads]
        .sort(
          (left, right) =>
            right.comments + right.votes - (left.comments + left.votes),
        )
        .slice(0, discussedThreads.length),
    [discussedThreads],
  );

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)]">
      <div className="blob blob1" />
      <div className="blob blob2" />
      <div className="blob blob3" />
      <div className="blob blob4" />
      <div className="blob blob5" />
      <Sidebar />

      <main
        className="min-h-screen"
        style={{ marginLeft: "var(--sidebar-width, 220px)" }}
      >
        <div className="max-w-[1220px] mx-auto px-6 py-8">
          <div className="flex flex-col gap-8 xl:flex-row xl:items-start">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3 pb-5 border-b border-[var(--bd-subtle)]">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.username}
                    className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                  />
                ) : (
                  <div
                    className={`w-9 h-9 rounded-full bg-gradient-to-br ${selfGradient} flex items-center justify-center text-sm font-bold text-white flex-shrink-0`}
                  >
                    {isAuthenticated ? selfInitials : "?"}
                  </div>
                )}

                <input
                  type="text"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onClick={() => {
                    if (!isAuthenticated) navigate("/login");
                  }}
                  placeholder={
                    isAuthenticated
                      ? "Start a thread..."
                      : "Sign in to start a thread..."
                  }
                  readOnly={!isAuthenticated}
                  className={`flex-1 bg-transparent text-sm text-[var(--text-2)] placeholder-[var(--text-5)] outline-none ${!isAuthenticated ? "cursor-pointer" : "cursor-text"}`}
                />

                <button
                  onClick={() => {
                    if (!isAuthenticated) navigate("/login");
                  }}
                  className="p-1.5 text-[var(--text-5)] hover:text-[var(--text-2)] transition-colors"
                >
                  <IcPen />
                </button>
              </div>

              <div className="flex items-center gap-1 py-3 border-b border-[var(--bd-subtle)] mb-1 overflow-x-auto">
                {FILTERS.map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                      activeFilter === filter
                        ? "bg-[var(--bg-card)] text-[var(--text-1)] border border-[var(--bd-normal)]"
                        : "text-[var(--text-4)] hover:text-[var(--text-2)]"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              <div>
                {loading ? (
                  <p className="py-8 text-sm text-[var(--text-5)]">
                    Loading forum threads...
                  </p>
                ) : error ? (
                  <p className="py-8 text-sm text-red-400">{error}</p>
                ) : threads.length ? (
                  threads.map((thread) => (
                    <ThreadItem key={thread.id} thread={thread} />
                  ))
                ) : (
                  <p className="py-8 text-sm text-[var(--text-5)]">
                    No threads for this filter.
                  </p>
                )}

                {!loading && !error && threads.length > 0 && (
                  <>
                    <div ref={loadMoreRef} className="h-2" />
                    {loadingMore ? (
                      <p className="py-4 text-center text-sm text-[var(--text-5)]">
                        Loading more...
                      </p>
                    ) : null}
                    {!mainHasMore ? (
                      <p className="py-4 text-center text-sm text-[var(--text-5)]">
                        You have reached the end.
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            </div>

            <aside className="w-full xl:w-[336px] xl:sticky xl:top-[72px] space-y-6 flex-shrink-0">
              <ForumSidebarCard
                icon={<IcFlame />}
                title="Most discussed in Forum"
                footer={
                  discussedHasMore ? (
                    <button
                      onClick={() => setDiscussedPage((page) => page + 1)}
                      disabled={discussedLoadingMore}
                      className="inline-flex items-center gap-2 text-[15px] font-semibold text-[var(--text-4)] hover:text-[var(--text-2)] transition-colors disabled:opacity-60"
                    >
                      {discussedLoadingMore ? "Loading..." : "View more"}
                      <span aria-hidden="true">-&gt;</span>
                    </button>
                  ) : null
                }
              >
                <div className="space-y-1">
                  {discussedLoading ? (
                    <p className="text-sm text-[var(--text-5)]">Loading...</p>
                  ) : mostDiscussedThreads.length ? (
                    mostDiscussedThreads.map((thread) => (
                      <SidebarThreadItem key={thread.id} thread={thread} />
                    ))
                  ) : (
                    <p className="text-sm text-[var(--text-5)]">
                      No threads yet.
                    </p>
                  )}
                </div>
              </ForumSidebarCard>

              <ForumSidebarCard
                icon={<IcClock />}
                title="Recent in Forum"
                footer={
                  recentHasMore ? (
                    <button
                      onClick={() => setRecentPage((page) => page + 1)}
                      disabled={recentLoadingMore}
                      className="inline-flex items-center gap-2 text-[15px] font-semibold text-[var(--text-4)] hover:text-[var(--text-2)] transition-colors disabled:opacity-60"
                    >
                      {recentLoadingMore ? "Loading..." : "View more"}
                      <span aria-hidden="true">-&gt;</span>
                    </button>
                  ) : null
                }
              >
                <div className="space-y-1">
                  {recentLoading ? (
                    <p className="text-sm text-[var(--text-5)]">Loading...</p>
                  ) : recentThreads.length ? (
                    recentThreads.map((thread) => (
                      <SidebarThreadItem
                        key={thread.id}
                        thread={thread}
                        compact
                      />
                    ))
                  ) : (
                    <p className="text-sm text-[var(--text-5)]">
                      No recent threads.
                    </p>
                  )}
                </div>
              </ForumSidebarCard>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
