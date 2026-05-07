import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useLang } from "../context/LanguageContext";
import Sidebar from "./Sidebar";
import { useState, useEffect, useRef } from "react";
import {
  getPosts,
  getPostsCached,
  getPostsPage,
  getTrendingPosts,
  getTrendingPostsCached,
  getTags,
  getPostStats,
} from "../services/postService";
import { useAuth } from "../context/AuthContext";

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

function getInitials(username = "") {
  const parts = username.trim().split(/[\s_.-]+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return username.slice(0, 2).toUpperCase();
}

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function readTime(seed = "") {
  let h = 0;
  for (let i = 0; i < String(seed).length; i++)
    h = String(seed).charCodeAt(i) + ((h << 5) - h);
  return 3 + (Math.abs(h) % 10);
}

// ── Icons ─────────────────────────────────────────────────────────────────────
const IcTriangle = () => (
  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 4l9 14H3L12 4z" />
  </svg>
);
const IcComment = () => (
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
      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
    />
  </svg>
);
const IcEye = () => (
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
      d="M2.458 12C3.732 7.943 7.523 5 12 5s8.268 2.943 9.542 7c-1.274 4.057-5.065 7-9.542 7S3.732 16.057 2.458 12z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 15a3 3 0 100-6 3 3 0 000 6z"
    />
  </svg>
);
const IcEdit = () => (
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
      d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
    />
  </svg>
);
const IcTag = () => (
  <svg
    className="w-3.5 h-3.5 text-[var(--text-4)]"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z"
    />
  </svg>
);
const IcForum = () => (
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
      d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z"
    />
  </svg>
);

// ── Featured Post Card (top grid — Hashnode style) ────────────────────────────
function FeaturedCard({ article, t }) {
  const gradient = getGradient(article.id ?? article.username ?? "");
  const initials = getInitials(article.username ?? "");
  const ago = timeAgo(article.publishedAt);
  const mins = readTime(article.id);

  return (
    <Link
      to={`/blog/${article.id}`}
      className="flex gap-3 p-3 border-b border-[var(--bd-normal)] hover:bg-[var(--bg-card-hover)] transition-colors group"
    >
      {/* Thumbnail */}
      <div className="flex-shrink-0 mt-0.5">
        {article.thumbnailUrl ? (
          <img
            src={article.thumbnailUrl}
            alt={article.title}
            className="w-[88px] h-[64px] rounded-lg object-cover opacity-90 group-hover:opacity-100 transition-opacity"
          />
        ) : (
          <div
            className={`w-[88px] h-[64px] rounded-lg bg-gradient-to-br ${gradient} opacity-60 group-hover:opacity-80 transition-opacity`}
          />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {/* Author row */}
        <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
          {article.authorAvatarUrl ? (
            <img
              src={article.authorAvatarUrl}
              alt={article.username}
              className="w-4 h-4 rounded-full object-cover flex-shrink-0"
            />
          ) : (
            <div
              className={`w-4 h-4 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-[7px] font-bold text-white flex-shrink-0`}
            >
              {initials[0]}
            </div>
          )}
          <span className="text-[11px] font-semibold text-[var(--text-2)] truncate">
            {article.username}
          </span>
          <span className="text-[var(--text-5)] text-[10px]">·</span>
          <span className="text-[10px] text-[var(--text-4)]">{ago}</span>
          <span className="text-[var(--text-5)] text-[10px]">·</span>
          <span className="text-[10px] text-[var(--text-4)]">
            {mins} min read
          </span>
        </div>

        {/* Title */}
        <h3 className="text-[13px] font-bold text-[var(--text-1)] leading-snug line-clamp-2 group-hover:text-[var(--text-1)] mb-2">
          {article.title}
        </h3>

        {/* Reaction badges */}
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 text-[10px] text-[var(--text-4)] bg-[var(--bg-page)] border border-[var(--bd-normal)] rounded-full px-2 py-0.5 hover:border-violet-500/50 hover:text-violet-400 transition-colors">
            <IcTriangle />
            <span>{article.likeCount ?? 0}</span>
          </span>
          <span
            className="flex items-center gap-1 text-[10px] text-[var(--text-4)] bg-[var(--bg-page)] border border-[var(--bd-normal)] rounded-full px-2 py-0.5 hover:border-cyan-500/50 hover:text-cyan-400 transition-colors"
            aria-label={t("home.views")}
          >
            <IcEye />
            <span>{article.viewCount ?? 0}</span>
          </span>
          <span className="flex items-center gap-1 text-[10px] text-[var(--text-4)] bg-[var(--bg-page)] border border-[var(--bd-normal)] rounded-full px-2 py-0.5 hover:border-teal-500/50 hover:text-teal-400 transition-colors">
            <IcComment />
            <span>{article.commentCount ?? 0}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

// ── Post Feed Item (Hashnode feed row) ───────────────────────────────────────
function PostFeedItem({ article, t }) {
  const gradient = getGradient(article.id ?? article.username ?? "");
  const initials = getInitials(article.username ?? "");
  const ago = timeAgo(article.publishedAt);
  const mins = readTime(article.id);

  return (
    <div className="py-5 border-b border-[var(--bd-normal)] last:border-0">
      {/* Author / blog line */}
      <div className="flex items-center gap-1.5 mb-2 flex-wrap">
        {article.authorAvatarUrl ? (
          <img
            src={article.authorAvatarUrl}
            alt={article.username}
            className="w-4 h-4 rounded-full object-cover flex-shrink-0"
          />
        ) : (
          <div
            className={`w-4 h-4 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-[7px] font-bold text-white flex-shrink-0`}
          >
            {initials[0]}
          </div>
        )}
        <span className="text-[11px] font-semibold text-[var(--text-2)]">
          {article.username}
        </span>
        {article.categoryName && (
          <>
            <span className="text-[10px] text-[var(--text-4)]">in</span>
            <span className="text-[11px] font-medium text-teal-500 hover:underline cursor-pointer">
              {article.categoryName}
            </span>
          </>
        )}
      </div>

      {/* Title + thumbnail row */}
      <div className="flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <Link to={`/blog/${article.id}`}>
            <h3 className="text-[15px] font-bold text-[var(--text-1)] leading-snug line-clamp-2 hover:text-[var(--text-1)] mb-1.5 cursor-pointer">
              {article.title}
            </h3>
          </Link>
          {/* Excerpt */}
          {article.summary && (
            <p className="text-[13px] text-[var(--text-4)] leading-relaxed line-clamp-2 mt-1 mb-0.5">
              {article.summary}
            </p>
          )}

          {/* Meta + actions */}
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <span className="text-[11px] text-[var(--text-4)]">
              {ago} · {mins} {t("home.readMin")}
            </span>
            <div className="flex items-center gap-2 ml-auto">
              <span className="flex items-center gap-1 text-[10px] text-[var(--text-4)] bg-[var(--bg-page)] border border-[var(--bd-normal)] rounded-full px-2 py-0.5 hover:border-violet-500/50 hover:text-violet-400 transition-colors cursor-pointer">
                <IcTriangle />
                <span>{article.likeCount ?? 0}</span>
              </span>
              <span
                className="flex items-center gap-1 text-[10px] text-[var(--text-4)] bg-[var(--bg-page)] border border-[var(--bd-normal)] rounded-full px-2 py-0.5 hover:border-cyan-500/50 hover:text-cyan-400 transition-colors cursor-pointer"
                aria-label={t("home.views")}
              >
                <IcEye />
                <span>{article.viewCount ?? 0}</span>
              </span>
              <span className="flex items-center gap-1 text-[10px] text-[var(--text-4)] bg-[var(--bg-page)] border border-[var(--bd-normal)] rounded-full px-2 py-0.5 hover:border-teal-500/50 hover:text-teal-400 transition-colors cursor-pointer">
                <IcComment />
                <span>{article.commentCount ?? 0}</span>
              </span>
            </div>
          </div>
          <div className="mt-2">
            <Link
              to={`/blog/${article.id}`}
              className="text-[11px] text-teal-500 hover:text-teal-400 flex items-center gap-1 w-fit transition-colors"
            >
              <IcComment />
              <span>{t("home.joinDiscussion")}</span>
            </Link>
          </div>
        </div>
        {article.thumbnailUrl && (
          <Link to={`/blog/${article.id}`} className="flex-shrink-0">
            <img
              src={article.thumbnailUrl}
              alt={article.title}
              className="w-[100px] h-[66px] rounded-xl object-cover opacity-85 hover:opacity-100 transition-opacity"
            />
          </Link>
        )}
      </div>
    </div>
  );
}

function ThreadFeedItem({ thread, t }) {
  const gradient = getGradient(thread.id ?? thread.authorUsername ?? "");
  const initials = getInitials(thread.authorUsername ?? "");
  const ago = timeAgo(thread.createdAt);

  return (
    <div className="py-5 border-b border-[var(--bd-normal)] last:border-0">
      <div className="flex items-center gap-1.5 mb-2 flex-wrap">
        {thread.authorAvatarUrl ? (
          <img
            src={thread.authorAvatarUrl}
            alt={thread.authorUsername}
            className="w-4 h-4 rounded-full object-cover flex-shrink-0"
          />
        ) : (
          <div
            className={`w-4 h-4 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-[7px] font-bold text-white flex-shrink-0`}
          >
            {initials[0]}
          </div>
        )}
        <span className="text-[11px] font-semibold text-[var(--text-2)]">
          {thread.authorUsername}
        </span>
        {thread.tag && (
          <>
            <span className="text-[10px] text-[var(--text-4)]">
              {t("home.inLabel")}
            </span>
            <span className="text-[11px] font-medium text-teal-500">
              #{String(thread.tag).replace(/^#/, "")}
            </span>
          </>
        )}
      </div>

      <div className="flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <Link to={`/forums/${thread.id}`}>
            <h3 className="text-[15px] font-bold text-[var(--text-1)] leading-snug line-clamp-2 hover:text-[var(--text-1)] mb-1.5 cursor-pointer">
              {thread.title}
            </h3>
          </Link>

          {thread.summary && (
            <p className="text-[13px] text-[var(--text-4)] leading-relaxed line-clamp-2 mt-1 mb-0.5">
              {thread.summary}
            </p>
          )}

          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <span className="text-[11px] text-[var(--text-4)]">{ago}</span>
            <div className="flex items-center gap-2 ml-auto">
              <span className="flex items-center gap-1 text-[10px] text-[var(--text-4)] bg-[var(--bg-page)] border border-[var(--bd-normal)] rounded-full px-2 py-0.5 hover:border-violet-500/50 hover:text-violet-400 transition-colors cursor-pointer">
                <IcTriangle />
                <span>{thread.voteCount ?? 0}</span>
              </span>
              <span className="flex items-center gap-1 text-[10px] text-[var(--text-4)] bg-[var(--bg-page)] border border-[var(--bd-normal)] rounded-full px-2 py-0.5 hover:border-teal-500/50 hover:text-teal-400 transition-colors cursor-pointer">
                <IcComment />
                <span>{thread.commentCount ?? 0}</span>
              </span>
            </div>
          </div>

          <div className="mt-2">
            <Link
              to={`/forums/${thread.id}`}
              className="text-[11px] text-teal-500 hover:text-teal-400 flex items-center gap-1 w-fit transition-colors"
            >
              <IcComment />
              <span>{t("home.viewThread")}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

const IcLink = () => (
  <svg
    className="w-4 h-4 text-[var(--text-4)]"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
    />
  </svg>
);

// ── Write Prompt ──────────────────────────────────────────────────────────────
function WritePrompt({ isAuthenticated, user, t }) {
  const navigate = useNavigate();
  const gradient = getGradient(user?.username ?? "guest");
  const initials = getInitials(user?.username ?? "?");

  return (
    <div className="flex items-center gap-3 mb-1 py-3.5 border-b border-[var(--bd-normal)]">
      {/* Avatar */}
      {isAuthenticated && user?.avatarUrl ? (
        <img
          src={user.avatarUrl}
          alt={user.username}
          className="w-8 h-8 rounded-full object-cover flex-shrink-0"
        />
      ) : (
        <div
          className={`w-8 h-8 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-white flex-shrink-0`}
        >
          {isAuthenticated ? (
            <span className="text-[11px] font-bold">{initials}</span>
          ) : (
            <IcEdit />
          )}
        </div>
      )}
      {/* Prompt input */}
      <button
        onClick={() => navigate(isAuthenticated ? "/write" : "/login")}
        className="flex-1 text-left text-sm text-[var(--text-4)] hover:text-[var(--text-3)] transition-colors"
      >
        {isAuthenticated ? t("home.writePrompt") : t("home.writePromptGuest")}
      </button>
      {/* Link icon */}
      <button
        onClick={() => navigate(isAuthenticated ? "/write" : "/login")}
        className="flex-shrink-0 hover:text-[var(--text-2)] transition-colors"
      >
        <IcLink />
      </button>
    </div>
  );
}

// ── Recent Comments Widget — top commented posts ──────────────────────────────
function RecentComments({ posts }) {
  // Show the posts with the most comments as a "popular discussion" list
  const topDiscussions = [...(posts ?? [])]
    .filter((p) => (p.commentCount ?? 0) > 0)
    .sort((a, b) => (b.commentCount ?? 0) - (a.commentCount ?? 0))
    .slice(0, 4);

  if (topDiscussions.length === 0) return null;

  return (
    <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--bd-normal)]">
        <IcComment />
        <h4 className="text-[11px] font-bold text-[var(--text-2)] uppercase tracking-widest flex-1">
          Popular Discussions
        </h4>
      </div>
      <div className="divide-y divide-[var(--bd-normal)]">
        {topDiscussions.map((p) => {
          const gradient = getGradient(p.id ?? p.username ?? "");
          const initials = getInitials(p.username ?? "");
          return (
            <Link
              key={p.id}
              to={`/blog/${p.id}`}
              className="block px-4 py-3 hover:bg-[var(--bg-card-hover)] transition-colors"
            >
              <p className="text-[12px] font-semibold text-[var(--text-1)] line-clamp-2 mb-1.5 hover:text-violet-400 transition-colors">
                {p.title}
              </p>
              <div className="flex items-center gap-1.5">
                {p.authorAvatarUrl ? (
                  <img
                    src={p.authorAvatarUrl}
                    alt={p.username}
                    className="w-3.5 h-3.5 rounded-full object-cover flex-shrink-0"
                  />
                ) : (
                  <div
                    className={`w-3.5 h-3.5 rounded-full bg-gradient-to-br ${gradient} flex-shrink-0`}
                  />
                )}
                <span className="text-[10px] font-semibold text-[var(--text-3)]">
                  @{p.username}
                </span>
                <span className="text-[var(--text-5)] text-[10px]">·</span>
                <IcComment />
                <span className="text-[10px] text-[var(--text-4)]">
                  {p.commentCount}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// ── Trending Topics Widget ────────────────────────────────────────────────────
function TrendingTopics({ tags, t, onTagClick }) {
  return (
    <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-4">
      <div className="flex items-center gap-2 mb-3">
        <IcTag />
        <h4 className="text-[11px] font-bold text-[var(--text-1)] uppercase tracking-widest">
          {t("home.trendingTopics")}
        </h4>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <button
            key={tag.slug ?? tag.name}
            onClick={() => onTagClick(tag.slug)}
            className="text-[11px] px-2.5 py-1 rounded-full bg-white/8 text-[var(--text-2)] hover:bg-violet-500/20 hover:text-white border border-white/10 hover:border-violet-500/30 transition-all"
          >
            {tag.name}
            {tag.usageCount > 0 && (
              <span className="ml-1 text-[9px] text-[var(--text-4)]">
                {tag.usageCount}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Hero Illustration SVG ─────────────────────────────────────────────────────
function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 280 220"
      fill="none"
      className="w-full max-w-[280px] drop-shadow-2xl"
    >
      {/* Background glow */}
      <ellipse
        cx="140"
        cy="170"
        rx="100"
        ry="20"
        fill="#7C3AED"
        opacity="0.12"
      />

      {/* Desk surface */}
      <rect
        x="30"
        y="168"
        width="220"
        height="10"
        rx="5"
        fill="#2DD4BF"
        opacity="0.25"
      />
      <rect
        x="50"
        y="178"
        width="6"
        height="28"
        rx="3"
        fill="#2DD4BF"
        opacity="0.15"
      />
      <rect
        x="224"
        y="178"
        width="6"
        height="28"
        rx="3"
        fill="#2DD4BF"
        opacity="0.15"
      />

      {/* Monitor */}
      <rect
        x="72"
        y="100"
        width="136"
        height="88"
        rx="8"
        fill="#0f0f1a"
        stroke="#7C3AED"
        strokeWidth="1.5"
        opacity="0.9"
      />
      <rect
        x="132"
        y="188"
        width="16"
        height="10"
        fill="#7C3AED"
        opacity="0.35"
      />
      <rect
        x="120"
        y="198"
        width="40"
        height="4"
        rx="2"
        fill="#7C3AED"
        opacity="0.2"
      />

      {/* Code on monitor */}
      <rect
        x="84"
        y="116"
        width="50"
        height="3.5"
        rx="1.75"
        fill="#7C3AED"
        opacity="0.7"
      />
      <rect
        x="84"
        y="126"
        width="72"
        height="3.5"
        rx="1.75"
        fill="#2DD4BF"
        opacity="0.6"
      />
      <rect
        x="92"
        y="136"
        width="44"
        height="3.5"
        rx="1.75"
        fill="#a78bfa"
        opacity="0.5"
      />
      <rect
        x="92"
        y="146"
        width="60"
        height="3.5"
        rx="1.75"
        fill="#2DD4BF"
        opacity="0.5"
      />
      <rect
        x="84"
        y="156"
        width="36"
        height="3.5"
        rx="1.75"
        fill="#7C3AED"
        opacity="0.6"
      />
      <rect
        x="84"
        y="166"
        width="52"
        height="3.5"
        rx="1.75"
        fill="#a78bfa"
        opacity="0.4"
      />

      {/* Cursor blink line */}
      <rect
        x="140"
        y="156"
        width="2"
        height="14"
        rx="1"
        fill="#2DD4BF"
        opacity="0.8"
      />

      {/* Person */}
      <ellipse cx="200" cy="190" rx="20" ry="7" fill="#7C3AED" opacity="0.15" />
      <rect
        x="188"
        y="138"
        width="24"
        height="46"
        rx="10"
        fill="#7C3AED"
        opacity="0.5"
      />
      <circle cx="200" cy="126" r="14" fill="#7C3AED" opacity="0.65" />
      {/* Face details */}
      <circle cx="196" cy="124" r="1.5" fill="white" opacity="0.5" />
      <circle cx="204" cy="124" r="1.5" fill="white" opacity="0.5" />
      <path
        d="M196 130 Q200 133 204 130"
        stroke="white"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.4"
      />

      {/* Arm toward keyboard */}
      <path
        d="M188 162 Q162 170 148 170"
        stroke="#7C3AED"
        strokeWidth="7"
        strokeLinecap="round"
        opacity="0.4"
      />

      {/* Keyboard */}
      <rect
        x="90"
        y="168"
        width="65"
        height="10"
        rx="3"
        fill="#1a1a2e"
        stroke="#7C3AED"
        strokeOpacity="0.3"
        strokeWidth="1"
      />
      <rect
        x="94"
        y="171"
        width="8"
        height="4"
        rx="1"
        fill="#7C3AED"
        opacity="0.3"
      />
      <rect
        x="105"
        y="171"
        width="8"
        height="4"
        rx="1"
        fill="#7C3AED"
        opacity="0.2"
      />
      <rect
        x="116"
        y="171"
        width="8"
        height="4"
        rx="1"
        fill="#2DD4BF"
        opacity="0.25"
      />
      <rect
        x="127"
        y="171"
        width="8"
        height="4"
        rx="1"
        fill="#7C3AED"
        opacity="0.2"
      />
      <rect
        x="138"
        y="171"
        width="8"
        height="4"
        rx="1"
        fill="#7C3AED"
        opacity="0.2"
      />
      <rect
        x="104"
        y="177"
        width="22"
        height="3"
        rx="1.5"
        fill="#2DD4BF"
        opacity="0.2"
      />

      {/* Floating decorations */}
      <circle cx="42" cy="72" r="5" fill="#2DD4BF" opacity="0.3" />
      <circle cx="248" cy="52" r="9" fill="#7C3AED" opacity="0.2" />
      <circle cx="258" cy="128" r="4" fill="#2DD4BF" opacity="0.25" />
      <circle cx="55" cy="148" r="3" fill="#a78bfa" opacity="0.3" />

      {/* Floating document */}
      <rect
        x="32"
        y="40"
        width="22"
        height="28"
        rx="3"
        fill="none"
        stroke="#a78bfa"
        strokeWidth="1.5"
        opacity="0.45"
      />
      <path
        d="M36 48h14M36 54h10M36 60h12"
        stroke="#a78bfa"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.35"
      />

      {/* Star sparkle */}
      <path
        d="M238 86l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z"
        fill="#2DD4BF"
        opacity="0.4"
      />
      <path
        d="M60 30l1.5 3.5 3.5 1.5-3.5 1.5L60 40l-1.5-3.5L55 35l3.5-1.5L60 30z"
        fill="#7C3AED"
        opacity="0.35"
      />
    </svg>
  );
}

// ── Home Page ─────────────────────────────────────────────────────────────────
const LATEST_OPTS = { limit: 6, sortBy: "published_at", sortDir: "desc" };
const POPULAR_OPTS = { limit: 6, sortBy: "view_count", sortDir: "desc" };
const TRENDING_OPTS = { limit: 4, days: 7 };
const PAGE_SIZE = 6;
const TABS = ["latestPosts", "popularTab"];

export default function Home() {
  const { t } = useLang();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTag = searchParams.get("tag") ?? "";

  const [latestPosts, setLatestPosts] = useState(
    () => (activeTag ? null : getPostsCached(LATEST_OPTS)) ?? [],
  );
  const [popularPosts, setPopularPosts] = useState(
    () => (activeTag ? null : getPostsCached(POPULAR_OPTS)) ?? [],
  );
  const [trendingPosts, setTrendingPosts] = useState(
    () => getTrendingPostsCached(TRENDING_OPTS) ?? [],
  );
  const [loading, setLoading] = useState(
    () => activeTag || getPostsCached(LATEST_OPTS) === null,
  );
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [tab, setTab] = useState(0);
  // Pagination — Latest
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  // Pagination — Popular
  const [popularPage, setPopularPage] = useState(1);
  const [popularHasNext, setPopularHasNext] = useState(true);
  const [popularLoadingMore, setPopularLoadingMore] = useState(false);
  // Sidebar: real tags + platform stats
  const [realTags, setRealTags] = useState([]);
  const [platformStats, setPlatformStats] = useState(null);
  const mountedRef = useRef(true);
  const feedLoadMoreRef = useRef(null);
  const sidebarScrollRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    setError("");
    setLoading(true);
    setLatestPosts([]);
    setPopularPosts([]);
    setPage(1);
    setPopularPage(1);
    setHasNext(true);
    setPopularHasNext(true);

    const latestOpts = {
      ...LATEST_OPTS,
      ...(activeTag ? { tagSlug: activeTag } : {}),
    };
    const popularOpts = {
      ...POPULAR_OPTS,
      ...(activeTag ? { tagSlug: activeTag } : {}),
    };

    const fetchLatest = getPosts(latestOpts).then((data) => {
      if (!mountedRef.current) return;
      setLatestPosts(data);
      setHasNext(data.length >= PAGE_SIZE);
      setPage(1);
    });

    const fetchPopular = getPosts(popularOpts).then((data) => {
      if (!mountedRef.current) return;
      setPopularPosts(data);
      setPopularHasNext(data.length >= PAGE_SIZE);
      setPopularPage(1);
    });

    const fetches = activeTag
      ? [fetchLatest, fetchPopular]
      : [
          fetchLatest,
          fetchPopular,
          getTrendingPosts(TRENDING_OPTS).then((data) => {
            if (!mountedRef.current) return;
            setTrendingPosts(data);
          }),
        ];

    Promise.all(fetches)
      .catch((err) => {
        if (!mountedRef.current) return;
        setError(err.message);
      })
      .finally(() => {
        if (mountedRef.current) setLoading(false);
      });

    return () => {
      mountedRef.current = false;
    };
  }, [retryCount, activeTag]);

  // Fetch sidebar data (tags + stats) once on mount
  useEffect(() => {
    getTags(20, 30)
      .then((data) => {
        if (mountedRef.current) setRealTags(data);
      })
      .catch(() => {});

    const statsCacheKey = "tf_posts_stats_cache_v1";
    const ttlMs = 5 * 60 * 1000;
    try {
      const raw = sessionStorage.getItem(statsCacheKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        const ts = Number(parsed?.ts ?? 0);
        if (parsed?.data && Date.now() - ts < ttlMs) {
          if (mountedRef.current) setPlatformStats(parsed.data);
          return;
        }
      }
    } catch {
      // ignore cache parse errors
    }

    getPostStats()
      .then((data) => {
        if (!mountedRef.current) return;
        setPlatformStats(data);
        try {
          sessionStorage.setItem(
            statsCacheKey,
            JSON.stringify({ ts: Date.now(), data }),
          );
        } catch {
          // ignore storage errors
        }
      })
      .catch(() => {});
  }, []);

  function handleTagClick(slug) {
    if (!slug) return;
    navigate(`/tags/${slug}`);
  }

  function handleSidebarWheel(event) {
    const sidebar = sidebarScrollRef.current;
    if (!sidebar) return;

    const { scrollTop, scrollHeight, clientHeight } = sidebar;
    const isScrollingDown = event.deltaY > 0;
    const isScrollingUp = event.deltaY < 0;
    const reachedBottom = scrollTop + clientHeight >= scrollHeight - 1;
    const reachedTop = scrollTop <= 0;

    if ((isScrollingDown && reachedBottom) || (isScrollingUp && reachedTop)) {
      window.scrollBy({ top: event.deltaY, left: 0, behavior: "auto" });
    }
  }

  async function handleLoadMore() {
    if (loadingMore || !hasNext) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const result = await getPostsPage({
        pageNumber: nextPage,
        pageSize: PAGE_SIZE,
        sortBy: "published_at",
        sortDir: "desc",
        ...(activeTag ? { tagSlug: activeTag } : {}),
      });
      if (!mountedRef.current) return;
      const newItems = result.content ?? [];
      setLatestPosts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        return [...prev, ...newItems.filter((p) => !existingIds.has(p.id))];
      });
      setPage(nextPage);
      setHasNext(result.hasNext ?? false);
    } catch {
      // silently ignore load-more errors — keep existing posts
    } finally {
      if (mountedRef.current) setLoadingMore(false);
    }
  }

  async function handleLoadMorePopular() {
    if (popularLoadingMore || !popularHasNext) return;
    setPopularLoadingMore(true);
    try {
      const nextPage = popularPage + 1;
      const result = await getPostsPage({
        pageNumber: nextPage,
        pageSize: PAGE_SIZE,
        sortBy: "view_count",
        sortDir: "desc",
        ...(activeTag ? { tagSlug: activeTag } : {}),
      });
      if (!mountedRef.current) return;
      const newItems = result.content ?? [];
      setPopularPosts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        return [...prev, ...newItems.filter((p) => !existingIds.has(p.id))];
      });
      setPopularPage(nextPage);
      setPopularHasNext(result.hasNext ?? false);
    } catch {
      // silently ignore
    } finally {
      if (mountedRef.current) setPopularLoadingMore(false);
    }
  }

  useEffect(() => {
    const sentinel = feedLoadMoreRef.current;
    if (!sentinel) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const currentFeedLength =
          tab === 1 ? popularPosts.length : latestPosts.length;
        if (
          !entry.isIntersecting ||
          loading ||
          !!error ||
          currentFeedLength === 0
        ) {
          return;
        }

        if (tab === 0) {
          if (hasNext && !loadingMore) handleLoadMore();
          return;
        }

        if (popularHasNext && !popularLoadingMore) handleLoadMorePopular();
      },
      { rootMargin: "300px 0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    tab,
    hasNext,
    popularHasNext,
    loading,
    error,
    latestPosts.length,
    popularPosts.length,
    loadingMore,
    popularLoadingMore,
  ]);

  // trendingPosts → NEW & POPULAR grid (independent API, no overlap with feed)
  const featuredPosts = trendingPosts;
  const feedPosts = tab === 1 ? popularPosts : latestPosts;

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)] transition-colors duration-300">
      {/* Blob background */}
      <div className="blob blob1" />
      <div className="blob blob2" />
      <div className="blob blob3" />
      <div className="blob blob4" />
      <div className="blob blob5" />

      {/* Sidebar */}
      <Sidebar />

      {/* Main content */}
      <main
        className="min-h-screen"
        style={{ marginLeft: "var(--sidebar-width, 220px)" }}
      >
        {/* Sticky top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-8 py-3 border-b border-[var(--bd-normal)] bg-[var(--bg-topbar)] backdrop-blur-xl">
          <h2 className="text-sm font-semibold text-[var(--text-2)]">
            {t("home.popularPosts")}
          </h2>
          <div className="flex items-center gap-2 text-xs text-[var(--text-4)]">
            <span>{t("home.last24h")}</span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse inline-block" />
              <span className="text-[var(--text-2)] font-semibold">
                {platformStats
                  ? platformStats.totalPosts.toLocaleString()
                  : "—"}
              </span>
              <span>{t("home.articles")}</span>
            </span>
            <span className="text-[var(--text-5)]">·</span>
            <span className="text-[var(--text-2)] font-semibold">
              {platformStats
                ? platformStats.totalAuthors.toLocaleString()
                : "—"}
            </span>
            <span>{t("home.writers")}</span>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-6">
          {/* Hero Banner */}
          <div className="relative rounded-2xl overflow-hidden mb-7 border border-[var(--bd-normal)] bg-gradient-to-br from-violet-950/70 via-indigo-950/50 to-teal-950/60">
            <div className="absolute inset-0 bg-gradient-to-r from-violet-600/8 to-teal-500/8" />
            <div className="relative flex items-center gap-6 px-10 py-10">
              <div className="flex-1">
                <h1 className="text-3xl font-extrabold leading-tight text-[var(--text-1)]">
                  {t("home.hero.line1")}
                </h1>
                <h1 className="text-3xl font-extrabold leading-tight text-[var(--text-4)] mb-6">
                  {t("home.hero.line2")}
                </h1>
                <p className="text-sm text-[var(--text-3)] leading-relaxed mb-7 max-w-md">
                  {t("home.hero.description")}
                </p>
                <button
                  onClick={() =>
                    document
                      .querySelector("#feed-section")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="px-7 py-2.5 rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 hover:from-violet-500 hover:to-teal-400 text-white font-semibold text-sm transition-all duration-200 shadow-lg shadow-violet-900/40 hover:shadow-violet-900/60 hover:-translate-y-0.5"
                >
                  {t("home.hero.cta")}
                </button>
              </div>
              <div className="flex-shrink-0">
                <HeroIllustration />
              </div>
            </div>
          </div>

          {/* Two-column layout */}
          <div className="flex gap-6" id="feed-section">
            {/* ── Left: Main Feed ── */}
            <div className="flex-1 min-w-0">
              {/* Write prompt */}
              <WritePrompt
                isAuthenticated={isAuthenticated}
                user={user}
                t={t}
              />

              {/* Tag filter banner */}
              {activeTag && (
                <div className="flex items-center gap-2.5 px-4 py-2.5 mb-4 mt-2 rounded-xl border border-teal-500/30 bg-teal-500/8">
                  <svg
                    className="w-3.5 h-3.5 text-teal-400 flex-shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z"
                    />
                  </svg>
                  <span className="text-sm text-[var(--text-3)] flex-1">
                    {t("home.tagFilterPosts")}{" "}
                    <span className="font-semibold text-teal-400">
                      #{activeTag}
                    </span>
                  </span>
                  <button
                    onClick={() => setSearchParams({})}
                    className="flex items-center gap-1.5 text-[11px] text-[var(--text-4)] hover:text-[var(--text-2)] transition-colors px-2 py-1 rounded-lg hover:bg-white/5"
                  >
                    <svg
                      className="w-3 h-3"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                    {t("home.clearFilter")}
                  </button>
                </div>
              )}

              {/* Featured posts (NEW & POPULAR — trending last 7 days) */}
              {!activeTag && !loading && !error && featuredPosts.length > 0 && (
                <div className="mb-5 border border-[var(--bd-normal)] rounded-xl overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2.5 border-b border-[var(--bd-normal)]">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-4)]">
                      {t("home.newAndPopular")}
                    </span>
                    <Link
                      to="/blogs"
                      className="text-[11px] font-semibold text-teal-500 hover:text-teal-400 transition-colors"
                    >
                      See more →
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-[var(--bd-normal)]">
                    <div className="flex flex-col">
                      {featuredPosts
                        .slice(0, Math.ceil(featuredPosts.length / 2))
                        .map((article) => (
                          <FeaturedCard key={article.id} article={article} t={t} />
                        ))}
                    </div>
                    <div className="flex flex-col">
                      {featuredPosts
                        .slice(Math.ceil(featuredPosts.length / 2))
                        .map((article) => (
                          <FeaturedCard key={article.id} article={article} t={t} />
                        ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Loading skeleton for featured */}
              {!activeTag && loading && (
                <div className="mb-5 border border-[var(--bd-normal)] rounded-xl overflow-hidden animate-pulse">
                  <div className="h-8 bg-[var(--bd-normal)] border-b border-[var(--bd-normal)]" />
                  <div className="grid grid-cols-2 divide-x divide-[var(--bd-normal)]">
                    {Array.from({ length: 2 }).map((_, i) => (
                      <div key={i} className="flex gap-3 p-3">
                        <div className="w-[88px] h-[64px] rounded-lg bg-[var(--bd-normal)] flex-shrink-0" />
                        <div className="flex-1 space-y-2 py-1">
                          <div className="h-2 bg-[var(--bd-normal)] rounded w-3/4" />
                          <div className="h-3 bg-[var(--bd-normal)] rounded w-full" />
                          <div className="h-3 bg-[var(--bd-normal)] rounded w-4/5" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab bar */}
              <div className="flex items-center gap-0 mb-1 border-b border-[var(--bd-normal)]">
                {TABS.map((key, i) => (
                  <button
                    key={key}
                    onClick={() => setTab(i)}
                    className={`px-4 py-2.5 text-xs font-semibold transition-all border-b-2 -mb-px ${
                      tab === i
                        ? "border-violet-500 text-violet-400"
                        : "border-transparent text-[var(--text-4)] hover:text-[var(--text-2)]"
                    }`}
                  >
                    {t(`home.${key}`)}
                  </button>
                ))}
              </div>

              {/* Feed list */}
              <div className="min-h-[200px]">
                {loading &&
                  Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="py-4 border-b border-[var(--bd-normal)] flex gap-3 animate-pulse"
                    >
                      <div className="w-7 flex flex-col items-center gap-2 pt-1">
                        <div className="w-4 h-4 rounded bg-[var(--bd-normal)]" />
                        <div className="w-3 h-3 rounded bg-[var(--bd-normal)]" />
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className="h-2.5 bg-[var(--bd-normal)] rounded w-1/4" />
                        <div className="h-3.5 bg-[var(--bd-normal)] rounded w-5/6" />
                        <div className="h-3.5 bg-[var(--bd-normal)] rounded w-4/6" />
                      </div>
                    </div>
                  ))}
                {!loading && error && (
                  <div className="flex flex-col items-center gap-4 py-14">
                    <svg
                      className="w-10 h-10 text-red-400/70"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM10.5 3.75a6.75 6.75 0 100 13.5 6.75 6.75 0 000-13.5zM21 21l-5.197-5.197"
                      />
                    </svg>
                    <p className="text-sm font-semibold text-red-400">
                      {t("home.serverError")}
                    </p>
                    <button
                      onClick={() => setRetryCount((c) => c + 1)}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors"
                    >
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
                          d="M4 4v5h.582M20 20v-5h-.581M4.582 9A8 8 0 0120 15m-.582-6A8 8 0 014 9"
                        />
                      </svg>
                      {t("home.retryButton")}
                    </button>
                  </div>
                )}
                {!loading &&
                  !error &&
                  feedPosts.length === 0 &&
                  latestPosts.length === 0 &&
                  popularPosts.length === 0 && (
                    <div className="text-center py-12 text-sm text-[var(--text-4)]">
                      {t("home.noPostsYet")}
                    </div>
                  )}
                {!loading &&
                  !error &&
                  feedPosts.map((item) => (
                    <PostFeedItem key={item.id} article={item} t={t} />
                  ))}
              </div>

              {!loading && !error && feedPosts.length > 0 && (
                <div className="mt-6 flex flex-col items-center gap-2">
                  <div ref={feedLoadMoreRef} className="h-2 w-full" />

                  {tab === 0 && loadingMore ? (
                    <span className="text-sm text-[var(--text-4)] select-none">
                      <span className="flex items-center gap-2">
                        <span className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin inline-block" />
                        {t("home.loadMoreLoading")}
                      </span>
                    </span>
                  ) : null}

                  {tab === 1 && popularLoadingMore ? (
                    <span className="text-sm text-[var(--text-4)] select-none">
                      <span className="flex items-center gap-2">
                        <span className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin inline-block" />
                        {t("home.loadMoreLoading")}
                      </span>
                    </span>
                  ) : null}

                  {(tab === 0 ? !hasNext : !popularHasNext) ? (
                    <span className="text-xs text-[var(--text-5)] select-none">
                      {t("home.noMorePosts")}
                    </span>
                  ) : null}
                </div>
              )}
            </div>

            {/* ── Right Sidebar ── */}
            <div className="w-[272px] flex-shrink-0">
              <div
                ref={sidebarScrollRef}
                onWheel={handleSidebarWheel}
                className="sticky top-[53px] space-y-4 max-h-[calc(100vh-61px)] overflow-y-auto pr-1"
              >
                <RecentComments posts={latestPosts} />
                <TrendingTopics
                  tags={realTags}
                  t={t}
                  onTagClick={handleTagClick}
                />

                <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--bd-normal)]">
                    <div className="flex items-center gap-2">
                      <IcForum />
                      <h4 className="text-[11px] font-bold text-[var(--text-1)] uppercase tracking-widest">
                        {t("home.forumTitle")}
                      </h4>
                    </div>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-[12px] text-[var(--text-3)] mb-2">
                      {t("home.noForumThreadsYet")}
                    </p>
                    <Link
                      to="/forums"
                      className="text-[10px] font-semibold px-2 py-1 rounded-md bg-teal-500/15 text-teal-400 border border-teal-500/30 hover:bg-teal-500/25 transition-colors"
                    >
                      {t("home.newThread")}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
