import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LanguageContext";
import Sidebar from "./Sidebar";
import {
  addForumThreadComment,
  followForumThread,
  getCachedForumThreadFollowStatus,
  getForumThreadComments,
  getForumThreadDetail,
  getForumThreadFollowStatus,
  getForumThreads,
  prefetchForumThreadFollowStatus,
  toggleForumThreadVote,
  unfollowForumThread,
} from "../services/forumService";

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
  let h = 0;
  for (let i = 0; i < str.length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
  return GRADIENTS[Math.abs(h) % GRADIENTS.length];
}

function getInitials(u = "") {
  const p = u.trim().split(/[\s_.-]+/);
  return p.length >= 2
    ? (p[0][0] + p[1][0]).toUpperCase()
    : u.slice(0, 2).toUpperCase() || "?";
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

const IcBookmark = ({ filled = false }) => (
  <svg
    viewBox="0 0 24 24"
    fill={filled ? "currentColor" : "none"}
    className="w-4 h-4"
  >
    <path
      d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IcUserOutline = () => (
  <svg
    className="w-4 h-4"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
    />
  </svg>
);

function fallbackFromListThread(raw) {
  if (!raw) return null;
  return {
    id: raw.id,
    title: raw.title,
    body: raw.summary || "",
    voteCount: raw.votes || 0,
    commentCount: raw.comments || 0,
    authorUsername: raw.author,
    authorAvatarUrl: null,
    authorBio: "",
    createdAt: raw.time,
    voted: false,
    tag: null,
  };
}

export default function ForumThreadDetail() {
  const { t } = useLang();
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, accessToken } = useAuth();
  const toastTimeoutRef = useRef(null);

  const fallbackThread = useMemo(
    () => fallbackFromListThread(location.state?.thread),
    [location.state],
  );
  const focusCommentId = useMemo(() => {
    const q = new URLSearchParams(location.search);
    return q.get("commentId") || null;
  }, [location.search]);

  const [thread, setThread] = useState(fallbackThread);
  const [comments, setComments] = useState([]);
  const [relatedThreads, setRelatedThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [error, setError] = useState("");
  const [commentDraft, setCommentDraft] = useState("");
  const [posting, setPosting] = useState(false);
  const [bookmarked, setBookmarked] = useState(null);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const [bookmarkStatusLoading, setBookmarkStatusLoading] = useState(false);
  const followRequestSeqRef = useRef(0);
  const [toast, setToast] = useState({
    visible: false,
    message: "",
    loginCta: false,
  });
  const orderedComments = useMemo(() => {
    if (!focusCommentId) return comments;
    const idx = comments.findIndex((c) => String(c.id) === String(focusCommentId));
    if (idx <= 0) return comments;
    const next = [...comments];
    const [focused] = next.splice(idx, 1);
    next.unshift(focused);
    return next;
  }, [comments, focusCommentId]);

  const showToast = (message, { loginCta = false, duration = 3000 } = {}) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }

    setToast({ visible: true, message, loginCta });
    toastTimeoutRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, duration);
  };

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setCommentsLoading(true);
      setError("");

      try {
        const detail = await getForumThreadDetail(id);
        if (!active) return;
        setThread(detail);
      } catch (e) {
        if (!active) return;
        if (!fallbackThread)
          setError(e.message || t("forumThreadDetail.threadNotFound"));
      } finally {
        if (active) setLoading(false);
      }

      try {
        const list = await getForumThreadComments(id);
        if (!active) return;
        const sorted = [...(list || [])].sort(
          (a, b) =>
            new Date(b?.createdAt || 0).getTime() -
            new Date(a?.createdAt || 0).getTime(),
        );
        setComments(sorted);
      } catch {
        if (active) setComments([]);
      } finally {
        if (active) setCommentsLoading(false);
      }

      try {
        const pageData = await getForumThreads({
          filter: "This Week",
          page: 0,
          size: 6,
        });
        if (!active) return;
        const items = (pageData?.content || []).filter(
          (t) => String(t.id) !== String(id),
        );
        setRelatedThreads(items.slice(0, 5));
      } catch {
        if (active) setRelatedThreads([]);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [id, fallbackThread, t]);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!focusCommentId) return;
    const timer = window.setTimeout(() => {
      const selectorId =
        typeof CSS !== "undefined" && CSS.escape
          ? CSS.escape(String(focusCommentId))
          : String(focusCommentId);
      const el = document.querySelector(`[data-comment-id="${selectorId}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [focusCommentId, orderedComments.length]);

  useEffect(() => {
    let isActive = true;
    const requestSeq = ++followRequestSeqRef.current;

    if (!id) return;
    if (!isAuthenticated || !accessToken) {
      setBookmarked(false);
      setBookmarkStatusLoading(false);
      return;
    }
    const cachedFollow = getCachedForumThreadFollowStatus(id, accessToken);
    if (cachedFollow) {
      setBookmarked(Boolean(cachedFollow.following));
      setBookmarkStatusLoading(false);
      return;
    }
    setBookmarkStatusLoading(true);
    getForumThreadFollowStatus(id, accessToken)
      .then((data) => {
        if (!isActive || requestSeq !== followRequestSeqRef.current) return;
        setBookmarked(Boolean(data?.following));
      })
      .catch(() => {})
      .finally(() => {
        if (!isActive || requestSeq !== followRequestSeqRef.current) return;
        setBookmarkStatusLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [id, isAuthenticated, accessToken]);

  async function onToggleVote() {
    if (!isAuthenticated || !accessToken) {
      showToast(t("forumThreadDetail.signInToVote"), { loginCta: true });
      return;
    }

    try {
      const voted = await toggleForumThreadVote(id, accessToken);
      setThread((prev) => {
        if (!prev) return prev;
        const diff = voted ? 1 : -1;
        return {
          ...prev,
          voted,
          voteCount: Math.max(0, (prev.voteCount || 0) + diff),
        };
      });
    } catch (e) {
      showToast(e.message || t("forumThreadDetail.voteFailed"));
    }
  }

  async function onSubmitComment(e) {
    e.preventDefault();
    const body = commentDraft.trim();
    if (!body) return;

    if (!isAuthenticated || !accessToken) {
      showToast(t("forumThreadDetail.signInToComment"), { loginCta: true });
      return;
    }

    setPosting(true);
    try {
      const created = await addForumThreadComment(id, body, accessToken);
      setComments((prev) => [created, ...prev]);
      setThread((prev) =>
        prev ? { ...prev, commentCount: (prev.commentCount || 0) + 1 } : prev,
      );
      setCommentDraft("");
    } catch (e) {
      showToast(e.message || t("forumThreadDetail.commentFailed"));
    } finally {
      setPosting(false);
    }
  }

  function onBookmarkClick() {
    if (!isAuthenticated || !accessToken) {
      showToast(t("forumThreadDetail.signInToBookmark"), { loginCta: true });
      return;
    }
    if (bookmarkLoading) return;
    const requestSeq = ++followRequestSeqRef.current;
    const wasFollowing = Boolean(bookmarked);
    setBookmarked(!wasFollowing);
    setBookmarkLoading(true);
    const action = wasFollowing ? unfollowForumThread : followForumThread;
    action(id, accessToken)
      .then((data) => {
        if (requestSeq !== followRequestSeqRef.current) return;
        setBookmarked(Boolean(data?.following));
      })
      .catch(() => {
        if (requestSeq !== followRequestSeqRef.current) return;
        setBookmarked(wasFollowing);
      })
      .finally(() => {
        if (requestSeq !== followRequestSeqRef.current) return;
        setBookmarkLoading(false);
      });
  }

  function prefetchThreadDetail(threadId) {
    if (!threadId) return;
    getForumThreadDetail(threadId).catch(() => {});
    prefetchForumThreadFollowStatus(threadId, accessToken).catch(() => {});
  }

  if (loading && !thread) {
    return (
      <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-1)]">
        <Sidebar />
        <main
          className="min-h-screen flex items-center justify-center"
          style={{ marginLeft: "var(--sidebar-width, 220px)" }}
        >
          <p className="text-sm text-[var(--text-4)]">
            {t("forumThreadDetail.loadingThread")}
          </p>
        </main>
      </div>
    );
  }

  if (error && !thread) {
    return (
      <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-1)]">
        <Sidebar />
        <main
          className="min-h-screen flex items-center justify-center"
          style={{ marginLeft: "var(--sidebar-width, 220px)" }}
        >
          <div className="text-center">
            <p className="text-sm text-red-400">{error}</p>
            <Link
              to="/forums"
              className="text-xs text-teal-400 hover:underline mt-2 inline-block"
            >
              {t("forumThreadDetail.backToForums")}
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const authorName = thread?.authorUsername || "unknown";
  const authorGradient = getGradient(authorName);
  const authorInitials = getInitials(authorName);

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)] transition-colors duration-300">
      <div
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 px-4 py-3 rounded-xl bg-zinc-800 border border-zinc-700 shadow-xl text-sm text-white transition-all duration-300 ${
          toast.visible
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-4 pointer-events-none"
        }`}
      >
        <svg
          className="w-4 h-4 text-yellow-400 flex-shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
          />
        </svg>
        <span>{toast.message}</span>
        {toast.loginCta && (
          <button
            onClick={() => {
              setToast((prev) => ({ ...prev, visible: false }));
              navigate("/login");
            }}
            className="ml-2 text-violet-400 hover:text-violet-300 font-semibold text-xs underline underline-offset-2"
          >
            {t("home.nav.signIn")}
          </button>
        )}
      </div>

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
          <div className="flex gap-6 xl:gap-8">
            <section className="flex-1 min-w-0">
              <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-6 shadow-[0_8px_24px_rgba(15,23,42,0.12)]">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    {thread?.authorAvatarUrl ? (
                      <img
                        src={thread.authorAvatarUrl}
                        alt={authorName}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className={`w-8 h-8 rounded-full bg-gradient-to-br ${authorGradient} flex items-center justify-center text-[10px] font-bold text-white`}
                      >
                        {authorInitials}
                      </div>
                    )}
                    <div className="flex flex-col leading-tight">
                      <Link
                        to={`/author/${encodeURIComponent(authorName)}`}
                        className="text-sm font-semibold text-[var(--text-2)] hover:text-teal-400 transition-colors"
                      >
                        {authorName}
                      </Link>
                      <span className="text-xs text-[var(--text-5)]">
                        {timeAgo(thread?.createdAt)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={onBookmarkClick}
                    disabled={bookmarkLoading}
                    title={
                      bookmarked === true
                        ? t("forumThreadDetail.bookmarked")
                        : t("forumThreadDetail.bookmark")
                    }
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors disabled:opacity-60 ${bookmarked === true ? "border-teal-400 text-teal-400 bg-teal-500/10" : "border-[var(--bd-normal)] text-[var(--text-5)] hover:text-[var(--text-2)]"}`}
                  >
                    <IcBookmark filled={Boolean(bookmarked)} />
                  </button>
                </div>

                <h1 className="text-[28px] md:text-[32px] font-black leading-tight text-[var(--text-1)] mb-4">
                  {thread?.title}
                </h1>

                <p className="text-[15px] leading-8 text-[var(--text-2)] whitespace-pre-wrap">
                  {thread?.body}
                </p>

                {thread?.tag && (
                  <div className="mt-4">
                    <Link
                      to={`/tags/${encodeURIComponent(String(thread.tag).replace(/^#/, "").toLowerCase())}?tab=threads`}
                      className="inline-flex px-3 py-1 rounded-full text-xs border border-[var(--bd-normal)] bg-[var(--bg-base)] text-[var(--text-4)] hover:text-teal-400 hover:border-teal-500/40 transition-colors"
                    >
                      #{String(thread.tag).replace(/^#/, "")}
                    </Link>
                  </div>
                )}

                <div className="mt-5 flex items-center gap-5 text-[var(--text-4)]">
                  <button
                    onClick={onToggleVote}
                    className={`inline-flex items-center gap-1.5 text-sm transition-colors ${thread?.voted ? "text-teal-400" : "hover:text-[var(--text-2)]"}`}
                  >
                    <IcTriangle /> {thread?.voteCount || 0}
                  </button>
                  <span className="inline-flex items-center gap-1.5 text-sm">
                    <IcComment /> {thread?.commentCount || comments.length}
                  </span>
                </div>
              </div>

              <div className="mt-7">
                <h2 className="text-[20px] font-bold mb-3">
                  {t("forumThreadDetail.responses")} (
                  {thread?.commentCount || comments.length})
                </h2>

                {isAuthenticated ? (
                  <form
                    onSubmit={onSubmitComment}
                    className="mb-6 rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-4"
                  >
                    <textarea
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      placeholder={t("forumThreadDetail.commentPlaceholder")}
                      className="w-full h-28 rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-page)] px-4 py-3 text-sm text-[var(--text-2)] placeholder-[var(--text-5)] outline-none"
                    />
                    <button
                      type="submit"
                      disabled={posting || !commentDraft.trim()}
                      className="mt-3 px-4 py-2 rounded-lg text-sm font-semibold bg-blue-500 text-white disabled:opacity-60"
                    >
                      {posting
                        ? t("forumThreadDetail.posting")
                        : t("forumThreadDetail.comment")}
                    </button>
                  </form>
                ) : (
                  <div className="mb-6 rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full border border-[var(--bd-normal)] bg-[var(--bg-page)] flex items-center justify-center text-[var(--text-5)] flex-shrink-0">
                        <IcUserOutline />
                      </div>
                      <p className="text-sm sm:text-[15px] leading-tight text-[var(--text-3)]">
                        <span className="text-teal-400 font-semibold">
                          {t("home.nav.signIn")}
                        </span>{" "}
                        {t("forumThreadDetail.signInToJoinDiscussion")}
                      </p>
                    </div>
                    <button
                      onClick={() => navigate("/login")}
                      className="px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-violet-600 to-teal-500 hover:from-violet-500 hover:to-teal-400 text-white transition-colors flex-shrink-0"
                    >
                      {t("home.nav.signIn")}
                    </button>
                  </div>
                )}

                <div className="space-y-6">
                  {commentsLoading ? (
                    <p className="text-sm text-[var(--text-5)]">
                      {t("forumThreadDetail.loadingComments")}
                    </p>
                  ) : orderedComments.length === 0 ? (
                    <p className="text-sm text-[var(--text-5)]">
                      {t("forumThreadDetail.noCommentsYet")}
                    </p>
                  ) : (
                    orderedComments.map((c) => {
                      const cg = getGradient(c.authorUsername || c.id);
                      return (
                        <article
                          key={c.id}
                          data-comment-id={c.id}
                          className={`border-b border-[var(--bd-subtle)] pb-5 last:border-b-0 rounded-lg transition-colors ${
                            String(c.id) === String(focusCommentId)
                              ? "ring-1 ring-teal-500/40 px-2"
                              : ""
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {c.authorAvatarUrl ? (
                              <img
                                src={c.authorAvatarUrl}
                                alt={c.authorUsername}
                                className="w-8 h-8 rounded-full object-cover"
                              />
                            ) : (
                              <div
                                className={`w-8 h-8 rounded-full bg-gradient-to-br ${cg} flex items-center justify-center text-[10px] font-bold text-white`}
                              >
                                {getInitials(c.authorUsername || "?")}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <Link
                                  to={`/author/${encodeURIComponent(c.authorUsername || "unknown")}`}
                                  className="text-sm font-semibold text-[var(--text-2)] hover:text-teal-400 transition-colors"
                                >
                                  {c.authorUsername}
                                </Link>
                                <span className="text-xs text-[var(--text-5)]">
                                  {timeAgo(c.createdAt)}
                                </span>
                              </div>
                              <p className="mt-1.5 text-sm leading-7 text-[var(--text-3)] whitespace-pre-wrap">
                                {c.body}
                              </p>
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            </section>

            <aside className="w-80 flex-shrink-0">
              <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden sticky top-[72px]">
                <div className="px-5 py-4 border-b border-[var(--bd-normal)]">
                  <h3 className="text-[20px] font-black text-[var(--text-1)]">
                    {t("forumThreadDetail.recentInForum")}
                  </h3>
                </div>
                <div className="divide-y divide-[var(--bd-normal)]">
                  {relatedThreads.length === 0 ? (
                    <p className="px-5 py-4 text-sm text-[var(--text-5)]">
                      {t("forumThreadDetail.noRelatedThreads")}
                    </p>
                  ) : (
                    relatedThreads.map((rt) => (
                      <Link
                        key={rt.id}
                        to={`/forums/${rt.id}`}
                        onMouseEnter={() => prefetchThreadDetail(rt.id)}
                        onFocus={() => prefetchThreadDetail(rt.id)}
                        className="block group px-5 py-4 hover:bg-[var(--bg-card-hover)] transition-colors"
                      >
                        <p className="text-[14px] font-bold leading-snug text-[var(--text-1)] group-hover:text-teal-400 transition-colors line-clamp-2">
                          {rt.title}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-[12px] text-[var(--text-4)]">
                            @{rt.authorUsername || t("tagDetail.unknown")}
                          </span>
                          <span className="text-[var(--text-4)]">
                            <IcComment />
                          </span>
                          <span className="text-[12px] text-[var(--text-4)]">
                            {rt.commentCount || 0}
                          </span>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
                <div className="px-5 py-4 border-t border-[var(--bd-normal)]">
                  <Link
                    to="/forums"
                    className="text-sm text-teal-400 hover:underline"
                  >
                    {t("forumThreadDetail.viewAllThreads")}
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
