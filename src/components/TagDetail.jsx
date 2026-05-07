import { useEffect, useMemo, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import Sidebar from "./Sidebar";
import { useLang } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import {
  followTag,
  getPost,
  getPostsPage,
  getTagFollowStatus,
  getTagStats,
  getTags,
  prefetchPostBookmarkStatus,
  unfollowTag,
} from "../services/postService";
import {
  getForumThreadDetail,
  getForumThreads,
  prefetchForumThreadFollowStatus,
} from "../services/forumService";

const PAGE_SIZE = 12;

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

function readTime(seed = "") {
  let h = 0;
  for (let i = 0; i < String(seed).length; i++) {
    h = String(seed).charCodeAt(i) + ((h << 5) - h);
  }
  return 2 + (Math.abs(h) % 6);
}

function getInitials(username = "") {
  const parts = username.trim().split(/[\s_.-]+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return username.slice(0, 2).toUpperCase() || "?";
}

function mergeById(current, incoming) {
  const map = new Map(current.map((item) => [String(item.id), item]));
  incoming.forEach((item) => {
    map.set(String(item.id), item);
  });
  return Array.from(map.values());
}

export default function TagDetail() {
  const { t } = useLang();
  const { accessToken, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const tabParam = (searchParams.get("tab") || "").toLowerCase();
  const loadMoreRef = useRef(null);

  const [activeTab, setActiveTab] = useState(
    tabParam === "threads" ? "Threads" : "Articles",
  );
  const [articles, setArticles] = useState([]);
  const [threads, setThreads] = useState([]);
  const [articlesPage, setArticlesPage] = useState(1);
  const [articlesHasMore, setArticlesHasMore] = useState(true);
  const [articlesLoadingMore, setArticlesLoadingMore] = useState(false);
  const [threadsPage, setThreadsPage] = useState(0);
  const [threadsHasMore, setThreadsHasMore] = useState(true);
  const [threadsLoadingMore, setThreadsLoadingMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tagStats, setTagStats] = useState({
    totalPosts: 0,
    totalThreads: 0,
    followerCount: 0,
  });
  const [weeklyTags, setWeeklyTags] = useState([]);
  const [isFollowing, setIsFollowing] = useState(
    Boolean(location.state?.bookmarked),
  );
  const [followLoading, setFollowLoading] = useState(false);
  const [authToast, setAuthToast] = useState(false);
  const followRequestSeqRef = useRef(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      setArticles([]);
      setThreads([]);
      setArticlesPage(1);
      setThreadsPage(0);
      setArticlesHasMore(true);
      setThreadsHasMore(true);
      setArticlesLoadingMore(false);
      setThreadsLoadingMore(false);
      setTagStats({ totalPosts: 0, totalThreads: 0, followerCount: 0 });

      try {
        const [articlesResult, threadsResult] = await Promise.all([
          getPostsPage({
            pageNumber: 1,
            pageSize: PAGE_SIZE,
            sortBy: "published_at",
            sortDir: "desc",
            tagSlug: slug,
          }),
          getForumThreads({
            filter: "All Time",
            tag: slug,
            page: 0,
            size: PAGE_SIZE,
          }),
        ]);

        if (!active) return;

        setArticles(articlesResult?.content ?? []);
        setThreads(threadsResult?.content ?? []);
        try {
          const statsResult = await getTagStats(slug);
          if (!active) return;
          setTagStats({
            totalPosts: Number(statsResult?.totalPosts ?? 0),
            totalThreads: Number(statsResult?.totalThreads ?? 0),
            followerCount: Number(statsResult?.followerCount ?? 0),
          });
        } catch {
          if (!active) return;
          setTagStats({
            totalPosts: Number(articlesResult?.content?.length ?? 0),
            totalThreads: Number(threadsResult?.content?.length ?? 0),
            followerCount: 0,
          });
        }
        setArticlesHasMore(articlesResult?.hasNext ?? false);

        const threadIsLast =
          typeof threadsResult?.last === "boolean"
            ? threadsResult.last
            : (threadsResult?.content ?? []).length < PAGE_SIZE;
        setThreadsHasMore(!threadIsLast);
      } catch (e) {
        if (!active) return;
        setError(e.message || "Failed to load tag detail.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    let active = true;
    const requestSeq = ++followRequestSeqRef.current;

    if (!isAuthenticated || !accessToken) {
      setIsFollowing(false);
      return () => {
        active = false;
      };
    }

    getTagFollowStatus(slug, accessToken)
      .then((data) => {
        if (
          !active ||
          requestSeq !== followRequestSeqRef.current
        )
          return;
        setIsFollowing(Boolean(data?.following));
        setTagStats((prev) => ({
          ...prev,
          followerCount: Number(data?.followerCount ?? prev.followerCount ?? 0),
        }));
      })
      .catch(() => {
        if (
          !active ||
          requestSeq !== followRequestSeqRef.current
        )
          return;
        setIsFollowing(false);
      });

    return () => {
      active = false;
    };
  }, [slug, accessToken, isAuthenticated]);

  useEffect(() => {
    if (location.state?.bookmarked) {
      setIsFollowing(true);
    }
  }, [slug, location.state]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [slug]);

  useEffect(() => {
    setActiveTab(tabParam === "threads" ? "Threads" : "Articles");
  }, [tabParam, slug]);

  useEffect(() => {
    let active = true;

    getTags(14, 7)
      .then((data) => {
        if (!active) return;
        const currentSlug = String(slug || "").toLowerCase();
        const items = (data || [])
          .filter(
            (tag) => String(tag?.slug || "").toLowerCase() !== currentSlug,
          )
          .slice(0, 14);
        setWeeklyTags(items);
      })
      .catch(() => {
        if (!active) return;
        setWeeklyTags([]);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  async function loadMoreArticles() {
    if (loading || articlesLoadingMore || !articlesHasMore) return;
    setArticlesLoadingMore(true);
    try {
      const nextPage = articlesPage + 1;
      const result = await getPostsPage({
        pageNumber: nextPage,
        pageSize: PAGE_SIZE,
        sortBy: "published_at",
        sortDir: "desc",
        tagSlug: slug,
      });
      const items = result?.content ?? [];
      setArticles((current) => mergeById(current, items));
      setArticlesPage(nextPage);
      setArticlesHasMore(result?.hasNext ?? false);
    } catch {
      setArticlesHasMore(false);
    } finally {
      setArticlesLoadingMore(false);
    }
  }

  async function loadMoreThreads() {
    if (loading || threadsLoadingMore || !threadsHasMore) return;
    setThreadsLoadingMore(true);
    try {
      const nextPage = threadsPage + 1;
      const result = await getForumThreads({
        filter: "All Time",
        tag: slug,
        page: nextPage,
        size: PAGE_SIZE,
      });
      const items = result?.content ?? [];
      setThreads((current) => mergeById(current, items));
      setThreadsPage(nextPage);

      const isLast =
        typeof result?.last === "boolean"
          ? result.last
          : items.length < PAGE_SIZE;
      setThreadsHasMore(!isLast);
    } catch {
      setThreadsHasMore(false);
    } finally {
      setThreadsLoadingMore(false);
    }
  }

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || loading || error) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        if (activeTab === "Articles") {
          if (articlesHasMore && !articlesLoadingMore) loadMoreArticles();
          return;
        }
        if (threadsHasMore && !threadsLoadingMore) loadMoreThreads();
      },
      { rootMargin: "300px 0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    activeTab,
    loading,
    error,
    articlesHasMore,
    articlesLoadingMore,
    threadsHasMore,
    threadsLoadingMore,
    articlesPage,
    threadsPage,
    slug,
  ]);

  const tagTitle = `#${String(slug || "").toLowerCase()}`;
  const followers = Number(tagStats?.followerCount ?? 0);
  const totalPosts = Number(tagStats?.totalPosts ?? 0);
  const totalThreads = Number(tagStats?.totalThreads ?? 0);

  const visibleItems = useMemo(() => {
    if (activeTab === "Articles") return articles;
    return threads;
  }, [activeTab, articles, threads]);

  const onToggleFollow = async () => {
    if (!isAuthenticated || !accessToken) {
      setAuthToast(true);
      window.setTimeout(() => setAuthToast(false), 3000);
      return;
    }

    if (followLoading) return;
    const requestSeq = ++followRequestSeqRef.current;
    const wasFollowing = Boolean(isFollowing);
    const previousFollowers = Number(tagStats?.followerCount ?? 0);

    setIsFollowing(!wasFollowing);
    setTagStats((prev) => ({
      ...prev,
      followerCount: Math.max(0, previousFollowers + (wasFollowing ? -1 : 1)),
    }));
    setFollowLoading(true);
    try {
      const data = wasFollowing
        ? await unfollowTag(slug, accessToken)
        : await followTag(slug, accessToken);
      if (requestSeq !== followRequestSeqRef.current) return;
      setIsFollowing(Boolean(data?.following));
      setTagStats((prev) => ({
        ...prev,
        followerCount: Number(data?.followerCount ?? prev.followerCount ?? 0),
      }));
    } catch {
      if (requestSeq !== followRequestSeqRef.current) return;
      setIsFollowing(wasFollowing);
      setTagStats((prev) => ({
        ...prev,
        followerCount: previousFollowers,
      }));
    } finally {
      if (requestSeq !== followRequestSeqRef.current) return;
      setFollowLoading(false);
    }
  };

  const handleArticlePrefetch = (postId) => {
    if (!postId) return;
    getPost(postId).catch(() => {});
    prefetchPostBookmarkStatus(postId, accessToken).catch(() => {});
  };

  const handleThreadPrefetch = (threadId) => {
    if (!threadId) return;
    getForumThreadDetail(threadId).catch(() => {});
    prefetchForumThreadFollowStatus(threadId, accessToken).catch(() => {});
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)]">
      <div className="blob blob1" />
      <div className="blob blob2" />
      <div className="blob blob3" />
      <div className="blob blob4" />
      <div className="blob blob5" />

      <div
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 px-4 py-3 rounded-xl bg-zinc-800 border border-zinc-700 shadow-xl text-sm text-white transition-all duration-300 ${
          authToast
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
        <span>{t("tagDetail.signInToFollow")}</span>
        <button
          onClick={() => {
            setAuthToast(false);
            navigate("/login");
          }}
          className="ml-2 text-violet-400 hover:text-violet-300 font-semibold text-xs underline underline-offset-2"
        >
          {t("home.nav.signIn")}
        </button>
      </div>

      <Sidebar />
      <main
        className="min-h-screen"
        style={{ marginLeft: "var(--sidebar-width, 220px)" }}
      >
        <div className="max-w-[1180px] mx-auto px-6 py-6">
          <section className="min-w-0 flex gap-6">
            <div className="flex-1 min-w-0">
              <div className="pb-5 border-b border-[var(--bd-normal)] mb-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h1 className="text-[34px] md:text-[42px] font-black tracking-tight text-[var(--text-1)] leading-none">
                      {tagTitle}
                    </h1>
                    <p className="mt-3 text-sm text-[var(--text-4)]">
                      {totalPosts} {t("tagDetail.posts")} · {totalThreads}{" "}
                      {t("tagDetail.threads")} · {followers}{" "}
                      {t("tagDetail.followers")}
                    </p>
                  </div>

                  <div className="flex items-center flex-shrink-0 pt-1">
                    <button
                      onClick={onToggleFollow}
                      disabled={followLoading}
                      title={isFollowing ? "Bookmarked tag" : "Bookmark tag"}
                      aria-label={isFollowing ? "Bookmarked tag" : "Bookmark tag"}
                      className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border transition-colors ${
                        isFollowing
                          ? "bg-violet-600/20 text-violet-300 border-violet-500/40"
                          : "bg-[var(--bg-card)] text-[var(--text-3)] border-[var(--bd-normal)] hover:text-[var(--text-2)]"
                      }`}
                    >
                      <svg
                        className="w-4 h-4"
                        viewBox="0 0 24 24"
                        fill={isFollowing ? "currentColor" : "none"}
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M19 21L12 16L5 21V5C5 3.89543 5.89543 3 7 3H17C18.1046 3 19 3.89543 19 5V21Z"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-7 border-b border-[var(--bd-normal)] mb-2">
                {[
                  { key: "Articles", label: t("tagDetail.articles") },
                  { key: "Threads", label: t("tagDetail.threadsTab") },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`pb-3 text-sm font-semibold border-b-2 -mb-px transition-colors ${
                      activeTab === tab.key
                        ? "border-violet-500 text-[var(--text-1)]"
                        : "border-transparent text-[var(--text-5)] hover:text-[var(--text-3)]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div>
                {loading ? (
                  <p className="py-8 text-sm text-[var(--text-5)]">
                    {t("tagDetail.loading")}
                  </p>
                ) : error ? (
                  <p className="py-8 text-sm text-red-400">{error}</p>
                ) : visibleItems.length === 0 ? (
                  <div className="min-h-[45vh] flex items-center justify-center">
                    <p className="text-center text-2xl md:text-3xl font-semibold text-[var(--text-4)]">
                      {t("tagDetail.noContent")}
                    </p>
                  </div>
                ) : activeTab === "Articles" ? (
                  visibleItems.map((a) => (
                    <article
                      key={a.id}
                      className="py-5 border-b border-[var(--bd-normal)]"
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-4)] mb-2 flex-wrap">
                            <span className="font-semibold text-[var(--text-2)]">
                              {a.username || t("tagDetail.unknown")}
                            </span>
                            <span>·</span>
                            <span>{timeAgo(a.publishedAt || a.createdAt)}</span>
                            <span>·</span>
                            <span>
                              {readTime(a.id)} {t("home.readMin")}
                            </span>
                          </div>
                          <Link
                            to={`/blog/${a.id}`}
                            onMouseEnter={() => handleArticlePrefetch(a.id)}
                            onFocus={() => handleArticlePrefetch(a.id)}
                            className="block text-[15px] font-bold leading-snug text-[var(--text-1)] hover:text-violet-400 transition-colors line-clamp-2"
                          >
                            {a.title}
                          </Link>
                          <p className="mt-1 text-[13px] text-[var(--text-4)] leading-relaxed line-clamp-2 mb-0.5">
                            {a.summary}
                          </p>
                          <Link
                            to={`/blog/${a.id}`}
                            onMouseEnter={() => handleArticlePrefetch(a.id)}
                            onFocus={() => handleArticlePrefetch(a.id)}
                            className="mt-2 inline-flex items-center gap-1.5 text-teal-400 text-[11px] font-medium hover:text-teal-300 transition-colors"
                          >
                            {t("home.joinDiscussion")}
                          </Link>
                        </div>

                        <div className="w-[210px] flex-shrink-0 flex items-center justify-end gap-2.5">
                          <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-5)]">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--bd-normal)]">
                              ▲ {a.likeCount || 0}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--bd-normal)]">
                              💬 {a.commentCount || 0}
                            </span>
                          </div>
                          {a.thumbnailUrl ? (
                            <img
                              src={a.thumbnailUrl}
                              alt={a.title}
                              className="w-[100px] h-[66px] rounded-xl object-cover border border-[var(--bd-normal)] opacity-90"
                            />
                          ) : (
                            <div className="w-[100px] h-[66px] rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)]" />
                          )}
                        </div>
                      </div>
                    </article>
                  ))
                ) : (
                  visibleItems.map((threadItem) => (
                    <article
                      key={threadItem.id}
                      className="py-5 border-b border-[var(--bd-normal)]"
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-4)] mb-2 flex-wrap">
                            {threadItem.authorAvatarUrl ? (
                              <img
                                src={threadItem.authorAvatarUrl}
                                alt={
                                  threadItem.authorUsername ||
                                  t("tagDetail.unknown")
                                }
                                className="w-4 h-4 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-4 h-4 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-[7px] font-bold text-white">
                                {getInitials(threadItem.authorUsername || "?")}
                              </div>
                            )}
                            <span className="font-semibold text-[var(--text-2)]">
                              {threadItem.authorUsername ||
                                t("tagDetail.unknown")}
                            </span>
                            <span>·</span>
                            <span>{timeAgo(threadItem.createdAt)}</span>
                          </div>
                          <Link
                            to={`/forums/${threadItem.id}`}
                            onMouseEnter={() =>
                              handleThreadPrefetch(threadItem.id)
                            }
                            onFocus={() => handleThreadPrefetch(threadItem.id)}
                            className="block text-[15px] font-bold leading-snug text-[var(--text-1)] hover:text-teal-400 transition-colors line-clamp-2"
                          >
                            {threadItem.title}
                          </Link>
                          <p className="mt-1 text-[13px] text-[var(--text-4)] leading-relaxed line-clamp-2 mb-0.5">
                            {threadItem.summary}
                          </p>
                          <Link
                            to={`/forums/${threadItem.id}`}
                            onMouseEnter={() =>
                              handleThreadPrefetch(threadItem.id)
                            }
                            onFocus={() => handleThreadPrefetch(threadItem.id)}
                            className="mt-2 inline-flex items-center gap-1.5 text-teal-400 text-[11px] font-medium hover:text-teal-300 transition-colors"
                          >
                            {t("home.joinDiscussion")}
                          </Link>
                        </div>

                        <div className="w-[210px] flex-shrink-0 flex items-center justify-end gap-2.5">
                          <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-5)]">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--bd-normal)]">
                              ▲ {threadItem.voteCount || 0}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--bd-normal)]">
                              💬 {threadItem.commentCount || 0}
                            </span>
                          </div>
                          <div className="w-[100px] h-[66px] rounded-xl border border-[var(--bd-normal)] bg-gradient-to-br from-violet-500/20 to-cyan-500/20" />
                        </div>
                      </div>
                    </article>
                  ))
                )}

                {!loading && !error && visibleItems.length > 0 && (
                  <div className="pt-4">
                    <div ref={loadMoreRef} className="h-2" />
                    {activeTab === "Articles" && articlesLoadingMore ? (
                      <p className="text-center text-sm text-[var(--text-5)]">
                        {t("tagDetail.loadingMoreArticles")}
                      </p>
                    ) : null}
                    {activeTab === "Threads" && threadsLoadingMore ? (
                      <p className="text-center text-sm text-[var(--text-5)]">
                        {t("tagDetail.loadingMoreThreads")}
                      </p>
                    ) : null}
                    {(
                      activeTab === "Articles"
                        ? !articlesHasMore
                        : !threadsHasMore
                    ) ? (
                      <p className="text-center text-xs text-[var(--text-5)] mt-1">
                        {t("tagDetail.reachedEnd")}
                      </p>
                    ) : null}
                  </div>
                )}
              </div>
            </div>

            <aside className="w-[272px] flex-shrink-0 hidden lg:block">
              <div className="sticky top-[53px] space-y-4 max-h-[calc(100vh-61px)] overflow-y-auto pr-1">
                <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[var(--bd-normal)]">
                    <h4 className="text-[12px] font-extrabold text-[var(--text-1)]">
                      {t("tagDetail.trendingTagsWeek")}
                    </h4>
                  </div>
                  <div className="divide-y divide-[var(--bd-normal)]">
                    {weeklyTags.length === 0 ? (
                      <p className="px-4 py-3 text-[12px] text-[var(--text-3)]">
                        {t("tagDetail.noTrendingTagsWeek")}
                      </p>
                    ) : (
                      weeklyTags.map((tag, idx) => (
                        <Link
                          key={tag.slug || tag.name || idx}
                          to={`/tags/${tag.slug}`}
                          className="grid grid-cols-[18px_1fr_auto] items-center gap-2 px-4 py-2.5 hover:bg-[var(--bg-card-hover)] transition-colors"
                        >
                          <span className="text-[12px] text-[var(--text-4)]">
                            {idx + 1}
                          </span>
                          <span className="text-[14px] font-semibold text-[var(--text-1)] truncate">
                            #{tag.slug || tag.name}
                          </span>
                          <span className="text-[12px] text-[var(--text-3)]">
                            {Number(tag.usageCount || 0).toLocaleString()}
                          </span>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </aside>
          </section>
        </div>
      </main>
    </div>
  );
}
