import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useLang } from "../context/LanguageContext";
import Sidebar from "./Sidebar";
import { getAuthorPublic, getAuthorPosts } from "../services/postService";

// -- Helpers -------------------------------------------------------------------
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

function getInitials(username = "") {
  const parts = username.trim().split(/[\s_.-]+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return username.slice(0, 2).toUpperCase();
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

function readTime(id = "") {
  let h = 0;
  const s = String(id);
  for (let i = 0; i < s.length; i++) h = s.charCodeAt(i) + ((h << 5) - h);
  return 3 + (Math.abs(h) % 10);
}

// -- Icons ---------------------------------------------------------------------
const IcHeart = () => (
  <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
    <path
      d="M12 21C12 21 3 14.5 3 8.5C3 5.42 5.42 3 8.5 3C10.24 3 11.91 3.81 13 5.08C14.09 3.81 15.76 3 17.5 3C20.58 3 23 5.42 23 8.5C23 14.5 12 21 12 21Z"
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

// -- Post item -----------------------------------------------------------------
function PostItem({
  post,
  authorAvatarUrl,
  authorUsername,
  gradient,
  initials,
}) {
  const date = post.publishedAt || post.createdAt;
  const mins = readTime(post.id);

  return (
    <div className="py-5 last:pb-0">
      {/* Author row */}
      <div className="flex items-center gap-2 mb-2">
        {authorAvatarUrl ? (
          <img
            src={authorAvatarUrl}
            alt={authorUsername}
            className="w-5 h-5 rounded-full object-cover flex-shrink-0"
          />
        ) : (
          <div
            className={`w-5 h-5 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-[8px] font-bold text-white flex-shrink-0`}
          >
            {initials}
          </div>
        )}
        <span className="text-xs text-[var(--text-3)]">{authorUsername}</span>
      </div>

      {/* Title + thumbnail */}
      <div className="flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <Link
            to={`/blog/${post.id}`}
            className="text-sm font-bold text-[var(--text-1)] leading-snug hover:text-teal-400 transition-colors line-clamp-2"
          >
            {post.title}
          </Link>

          <p className="mt-1 text-xs text-[var(--text-5)]">
            {timeAgo(date)} &middot; {mins} min read
          </p>

          {post.summary && (
            <p className="mt-1.5 text-xs text-[var(--text-4)] leading-relaxed line-clamp-2">
              {post.summary}
            </p>
          )}

          <div className="flex items-center gap-4 mt-2.5">
            <span className="flex items-center gap-1 text-xs text-[var(--text-5)]">
              <IcHeart />
              {post.likeCount ?? 0}
            </span>
            <span className="flex items-center gap-1 text-xs text-[var(--text-5)]">
              <IcComment />
              {post.commentCount ?? 0}
            </span>
          </div>
        </div>

        {post.thumbnailUrl && (
          <Link to={`/blog/${post.id}`} className="flex-shrink-0">
            <img
              src={post.thumbnailUrl}
              alt={post.title}
              className="w-20 h-14 object-cover rounded-lg border border-[var(--bd-subtle)]"
            />
          </Link>
        )}
      </div>
    </div>
  );
}

// -- AuthorProfile page --------------------------------------------------------
export default function AuthorProfile() {
  const { username } = useParams();
  useLang();

  const [author, setAuthor] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("articles");

  const gradient = getGradient(username);
  const initials = getInitials(username);

  useEffect(() => {
    setLoading(true);
    setPostsLoading(true);
    setError("");
    setAuthor(null);
    setPosts([]);
    window.scrollTo({ top: 0, behavior: "instant" });

    getAuthorPublic(username)
      .then(setAuthor)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));

    getAuthorPosts(username, 20)
      .then(setPosts)
      .catch(() => {})
      .finally(() => setPostsLoading(false));
  }, [username]);

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-1)]">
      <Sidebar />
      <main
        className="min-h-screen"
        style={{ marginLeft: "var(--sidebar-width, 220px)" }}
      >
        <div className="max-w-5xl mx-auto px-8 py-8">
          {loading && (
            <div className="flex flex-col items-center justify-center py-32 gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-teal-500/30 border-t-teal-500 animate-spin" />
              <p className="text-xs text-[var(--text-5)]">Loading profile�</p>
            </div>
          )}

          {!loading && error && (
            <div className="flex flex-col items-center justify-center py-32 gap-3 text-center">
              <p className="text-sm text-red-400">{error}</p>
              <Link to="/" className="text-xs text-teal-400 hover:underline">
                Go home
              </Link>
            </div>
          )}

          {!loading && !error && author && (
            <>
              {/* -- Header -- */}
              <div className="flex items-start justify-between gap-6 pb-6 border-b border-[var(--bd-subtle)]">
                <div className="flex items-start gap-5">
                  {author.avatarUrl ? (
                    <img
                      src={author.avatarUrl}
                      alt={author.username}
                      className="w-20 h-20 rounded-full object-cover flex-shrink-0"
                    />
                  ) : (
                    <div
                      className={`w-20 h-20 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-2xl font-bold text-white flex-shrink-0`}
                    >
                      {initials}
                    </div>
                  )}
                  <div className="mt-1">
                    <h1 className="text-2xl font-bold text-[var(--text-1)] leading-tight">
                      {author.username}
                    </h1>
                    {author.bio && (
                      <p className="mt-1.5 text-sm text-[var(--text-3)] max-w-lg leading-relaxed">
                        {author.bio}
                      </p>
                    )}
                  </div>
                </div>
                <Link
                  to="/"
                  className="flex-shrink-0 inline-flex items-center gap-1.5 text-xs text-[var(--text-4)] hover:text-[var(--text-1)] transition-colors mt-1"
                >
                  <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
                    <path
                      d="M15 18l-6-6 6-6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Back
                </Link>
              </div>

              {/* -- 2-column body -- */}
              <div className="flex gap-8 pt-8">
                {/* Left sidebar */}
                <aside className="w-60 flex-shrink-0 flex flex-col gap-4">
                  <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-4">
                    <h2 className="text-[10px] font-bold text-[var(--text-5)] uppercase tracking-widest mb-3">
                      About
                    </h2>
                    {author.bio ? (
                      <p className="text-sm text-[var(--text-3)] leading-relaxed">
                        {author.bio}
                      </p>
                    ) : (
                      <p className="text-sm text-[var(--text-5)] italic">
                        Nothing here yet.
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-4">
                    <h2 className="text-[10px] font-bold text-[var(--text-5)] uppercase tracking-widest mb-3">
                      Stats
                    </h2>
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[var(--text-4)]">Posts</span>
                        <span className="font-semibold text-[var(--text-1)]">
                          {author.totalPosts}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[var(--text-4)]">
                          Total likes
                        </span>
                        <span className="font-semibold text-[var(--text-1)]">
                          {author.totalLikes}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[var(--text-4)]">
                          Total comments
                        </span>
                        <span className="font-semibold text-[var(--text-1)]">
                          {author.totalComments}
                        </span>
                      </div>
                    </div>
                  </div>
                </aside>

                {/* Main / posts */}
                <div className="flex-1 min-w-0">
                  {/* Tabs */}
                  <div className="flex items-center gap-0 border-b border-[var(--bd-subtle)] mb-5">
                    {[
                      ["articles", "Articles"],
                      ["threads", "Threads"],
                      ["comments", "Comments"],
                    ].map(([key, label]) => (
                      <button
                        key={key}
                        onClick={() => setActiveTab(key)}
                        className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                          activeTab === key
                            ? "border-[var(--text-1)] text-[var(--text-1)]"
                            : "border-transparent text-[var(--text-4)] hover:text-[var(--text-2)]"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Articles tab */}
                  {activeTab === "articles" && (
                    <>
                      {postsLoading && (
                        <div className="flex justify-center py-10">
                          <div className="w-6 h-6 rounded-full border-2 border-teal-500/30 border-t-teal-500 animate-spin" />
                        </div>
                      )}

                      {!postsLoading && posts.length === 0 && (
                        <p className="text-sm text-[var(--text-5)] py-8 text-center">
                          No published posts yet.
                        </p>
                      )}

                      {!postsLoading && posts.length > 0 && (
                        <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] px-5 divide-y divide-[var(--bd-subtle)]">
                          {posts.map((post) => (
                            <PostItem
                              key={post.id}
                              post={post}
                              authorAvatarUrl={author.avatarUrl}
                              authorUsername={author.username}
                              gradient={gradient}
                              initials={initials}
                            />
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {/* Threads tab */}
                  {activeTab === "threads" && (
                    <p className="text-sm text-[var(--text-5)] py-8 text-center">
                      No threads yet.
                    </p>
                  )}

                  {/* Comments tab */}
                  {activeTab === "comments" && (
                    <p className="text-sm text-[var(--text-5)] py-8 text-center">
                      No comments yet.
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
