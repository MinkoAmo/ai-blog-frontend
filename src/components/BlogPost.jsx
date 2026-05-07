import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useLang } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import Sidebar from "./Sidebar";
import {
  getPost,
  getPosts,
  getPostComments,
  getPostLikesCount,
  getPostCommentsCount,
  getPostTags,
  getLikeStatus,
  likePost,
  unlikePost,
  likeComment,
  unlikeComment,
  getPostBookmarkStatus,
  getCachedPostBookmarkStatus,
  prefetchPostBookmarkStatus,
  bookmarkPost,
  unbookmarkPost,
  addComment,
  getAuthorPublic,
} from "../services/postService";
const APP_TIME_ZONE = "Asia/Bangkok";

// â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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
  return username.slice(0, 2).toUpperCase() || "?";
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
function formatDate(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: APP_TIME_ZONE,
  });
}
function parseHtmlToBlocks(html) {
  if (!html?.trim()) return [];
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const blocks = [];
    const pushParagraphFromText = (value) => {
      const raw = String(value ?? "").replace(/\r\n/g, "\n");
      const parts = raw
        .split(/\n+/)
        .map((part) => part.replace(/[ \t]+/g, " ").trim())
        .filter(Boolean);
      parts.forEach((text) => blocks.push({ type: "paragraph", text }));
    };

    const pushInlineFlow = (container) => {
      let buffer = "";
      container.childNodes.forEach((child) => {
        if (child.nodeType === 3) {
          buffer += child.textContent ?? "";
          return;
        }
        if (child.nodeType !== 1) return;
        const tag = child.tagName.toLowerCase();
        if (tag === "br") {
          buffer += "\n";
          return;
        }
        if (tag === "img") {
          pushParagraphFromText(buffer);
          buffer = "";
          const src = child.getAttribute("src")?.trim() ?? "";
          const alt = child.getAttribute("alt")?.trim() ?? "";
          if (src) blocks.push({ type: "image", src, alt });
          return;
        }
        buffer += child.textContent ?? "";
      });
      pushParagraphFromText(buffer);
    };

    doc.body.childNodes.forEach((node) => {
      if (node.nodeType === 3) {
        pushParagraphFromText(node.textContent);
        return;
      }
      if (node.nodeType !== 1) return;

      const tag = node.tagName.toLowerCase();
      const text = node.textContent?.trim() ?? "";
      const id = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 50);

      if (tag === "img") {
        const src = node.getAttribute("src")?.trim() ?? "";
        const alt = node.getAttribute("alt")?.trim() ?? "";
        if (src) blocks.push({ type: "image", src, alt });
        return;
      }

      if (tag === "p" || tag === "div" || tag === "section" || tag === "article") {
        pushInlineFlow(node);
        return;
      }

      if (tag === "h2") {
        if (text) blocks.push({ type: "h2", text, id });
        return;
      }
      if (tag === "h3" || tag === "h4") {
        if (text) blocks.push({ type: "h3", text, id });
        return;
      }
      if (tag === "blockquote") {
        blocks.push({
          type: "blockquote",
          text: node.querySelector("p")?.textContent?.trim() ?? text,
        });
        return;
      }
      if (tag === "pre") {
        const code = node.querySelector("code");
        const lang = (code?.className ?? "").replace(/language-/, "") || "code";
        blocks.push({ type: "code", lang, code: code?.textContent ?? text });
        return;
      }
      if (tag === "ul" || tag === "ol") {
        const items = [...node.querySelectorAll("li")]
          .map((li) => li.textContent?.trim() ?? "")
          .filter(Boolean);
        if (items.length) blocks.push({ type: "list", items });
        return;
      }

      if (node.querySelector("img")) {
        pushInlineFlow(node);
        return;
      }

      pushParagraphFromText(text);
    });
    return blocks.length ? blocks : [{ type: "paragraph", text: html }];
  } catch {
    return [{ type: "paragraph", text: html }];
  }
}
function mapPost(post) {
  const gradient = getGradient(post.id ?? "");
  const username = post.author?.username ?? "Unknown";
  const wordCount = (post.content ?? "")
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return {
    id: post.id,
    title: post.title ?? "",
    author: username,
    authorAvatarUrl: post.author?.avatarUrl ?? null,
    initials: getInitials(username),
    role: post.category?.name ?? "",
    gradient,
    readTime: `${Math.max(1, Math.round(wordCount / 200))} min`,
    publishDate: formatDate(post.publishedAt),
    timeAgo: timeAgo(post.publishedAt),
    tags: (post.tags ?? []).map((t) => (typeof t === "string" ? t : t.name)),
    excerpt: post.summary ?? post.aiSummary ?? "",
    content: parseHtmlToBlocks(post.content ?? ""),
    thumbnailUrl: post.thumbnailUrl ?? null,
  };
}

// â”€â”€ Icons â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const IcArrowLeft = () => (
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
      d="M19 12H5M12 5l-7 7 7 7"
    />
  </svg>
);
const IcHeart = ({ filled }) => (
  <svg
    className="w-4 h-4"
    fill={filled ? "currentColor" : "none"}
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
    />
  </svg>
);
const IcBookmark = ({ filled }) => (
  <svg
    className="w-4 h-4"
    fill={filled ? "currentColor" : "none"}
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
);
const IcShare = () => (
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
      d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
    />
  </svg>
);
const IcCopy = () => (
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
      d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
    />
  </svg>
);
const IcCheck = () => (
  <svg
    className="w-3.5 h-3.5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2.5}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);
const IcClock = () => (
  <svg
    className="w-3.5 h-3.5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <circle cx="12" cy="12" r="10" />
    <path strokeLinecap="round" d="M12 6v6l4 2" />
  </svg>
);
const IcComment = () => (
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
      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
    />
  </svg>
);
const IcCalendar = () => (
  <svg
    className="w-3.5 h-3.5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" />
  </svg>
);

// â”€â”€ Code block â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function CodeBlock({ lang, code }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className="my-6 rounded-xl overflow-hidden border border-white/10 shadow-xl">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#0d0d1a] border-b border-white/8">
        <span className="text-[10px] font-mono font-bold text-teal-400/80 uppercase tracking-widest">
          {lang}
        </span>
        <button
          onClick={copy}
          className="flex items-center gap-1.5 text-[11px] text-gray-400 hover:text-white transition-colors px-2 py-1 rounded hover:bg-white/10"
        >
          {copied ? <IcCheck /> : <IcCopy />}
          <span>{copied ? "Copied!" : "Copy"}</span>
        </button>
      </div>
      <pre className="overflow-x-auto px-5 py-4 bg-[#080810] text-sm font-mono text-gray-300 leading-6 whitespace-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

// â”€â”€ Content block renderer â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function ContentBlock({ block }) {
  switch (block.type) {
    case "paragraph":
      return (
        <p className="text-[var(--text-2)] leading-8 mb-5 text-[15px]">
          {block.text}
        </p>
      );
    case "h2":
      return (
        <h2
          id={block.id}
          className="text-xl font-bold text-[var(--text-1)] mt-10 mb-4 pb-3 border-b border-[var(--bd-subtle)] scroll-mt-20"
        >
          {block.text}
        </h2>
      );
    case "h3":
      return (
        <h3
          id={block.id}
          className="text-base font-bold text-[var(--text-1)] mt-7 mb-3 scroll-mt-20"
        >
          {block.text}
        </h3>
      );
    case "blockquote":
      return (
        <blockquote className="my-7 pl-5 border-l-4 border-teal-500/60 bg-teal-500/5 rounded-r-xl py-4 pr-5">
          <p className="text-[var(--text-2)] italic leading-7 text-[15px]">
            {block.text}
          </p>
        </blockquote>
      );
    case "code":
      return <CodeBlock lang={block.lang} code={block.code} />;
    case "list":
      return (
        <ul className="my-5 space-y-2.5">
          {block.items.map((item, i) => (
            <li
              key={i}
              className="flex items-start gap-3 text-[var(--text-2)] text-[15px]"
            >
              <span className="mt-[11px] w-1.5 h-1.5 rounded-full bg-teal-400 flex-shrink-0" />
              <span className="leading-7">{item}</span>
            </li>
          ))}
        </ul>
      );
    case "image":
      return (
        <figure className="my-7">
          <img
            src={block.src}
            alt={block.alt || "Post image"}
            loading="lazy"
            className="w-full max-w-3xl mx-auto rounded-2xl border border-[var(--bd-normal)] object-cover"
          />
          {block.alt ? (
            <figcaption className="mt-2 text-center text-xs text-[var(--text-4)]">
              {block.alt}
            </figcaption>
          ) : null}
        </figure>
      );
    default:
      return null;
  }
}

// â”€â”€ Table of Contents â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function TableOfContents({ blocks, activeId }) {
  const headings = blocks.filter((b) => b.type === "h2" || b.type === "h3");
  if (!headings.length) return null;
  return (
    <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-4">
      <p className="text-[10px] font-bold text-[var(--text-5)] uppercase tracking-widest mb-3">
        Table of Contents
      </p>
      <nav className="space-y-0.5">
        {headings.map((h) => (
          <a
            key={h.id}
            href={`#${h.id}`}
            className={`flex items-center gap-2 py-1.5 px-2 rounded-lg text-[13px] transition-all duration-150 ${
              h.type === "h3" ? "ml-3" : ""
            } ${
              activeId === h.id
                ? "bg-teal-500/15 text-teal-400 font-medium"
                : "text-[var(--text-3)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-1)]"
            }`}
          >
            {h.type === "h3" && (
              <span className="w-1 h-1 rounded-full bg-current opacity-50 flex-shrink-0" />
            )}
            <span className="leading-snug">{h.text}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}

// â”€â”€ Comment card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function CommentCard({ comment, onReply }) {
  const [liked, setLiked] = useState(Boolean(comment.likedByMe));
  const [likeCount, setLikeCount] = useState(Number(comment.likeCount ?? 0));
  const [likeLoading, setLikeLoading] = useState(false);
  const [showLoginHint, setShowLoginHint] = useState(null);
  const { isAuthenticated, accessToken } = useAuth();

  useEffect(() => {
    setLiked(Boolean(comment.likedByMe));
    setLikeCount(Number(comment.likeCount ?? 0));
  }, [comment.id, comment.likedByMe, comment.likeCount]);

  function handleLike() {
    if (!isAuthenticated) {
      setShowLoginHint("like");
      return;
    }
    if (!accessToken || likeLoading) return;
    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikeCount((prev) => (wasLiked ? Math.max(prev - 1, 0) : prev + 1));
    setLikeLoading(true);
    const action = wasLiked ? unlikeComment : likeComment;
    action(comment.postId, comment.id, accessToken)
      .then((data) => {
        setLiked(Boolean(data?.liked));
        setLikeCount(Number(data?.likeCount ?? 0));
      })
      .catch(() => {
        setLiked(wasLiked);
        setLikeCount((prev) => (wasLiked ? prev + 1 : Math.max(prev - 1, 0)));
      })
      .finally(() => setLikeLoading(false));
  }

  function handleReply() {
    if (!isAuthenticated) {
      setShowLoginHint("reply");
      return;
    }
    onReply?.(comment);
  }

  return (
    <div className="flex gap-3.5">
      {comment.authorAvatarUrl ? (
        <img
          src={comment.authorAvatarUrl}
          alt={comment.author}
          className="w-8 h-8 rounded-full object-cover flex-shrink-0 mt-0.5"
        />
      ) : (
        <div
          className={`w-8 h-8 rounded-full bg-gradient-to-br ${comment.gradient} flex-shrink-0 flex items-center justify-center text-[11px] font-bold text-white mt-0.5`}
        >
          {comment.initials}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="rounded-xl border border-[var(--bd-subtle)] bg-[var(--bg-card)] px-4 py-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[var(--text-1)]">
                {comment.author}
              </span>
              <span className="text-[11px] text-[var(--text-5)]">
                {comment.timeAgo}
              </span>
            </div>
          </div>
          <p className="text-sm text-[var(--text-2)] leading-relaxed">
            {comment.text}
          </p>
          {comment.moderationNote && (
            <p className="mt-2 text-[11px] text-amber-400/80 italic">
              â³ {comment.moderationNote}
            </p>
          )}
        </div>
        <div className="flex items-center gap-4 mt-1.5 px-1">
          <button
            onClick={handleLike}
            disabled={likeLoading}
            className={`flex items-center gap-1 text-[11px] transition-colors ${liked ? "text-rose-400" : "text-[var(--text-5)] hover:text-rose-400"}`}
          >
            <IcHeart filled={liked} />
            <span>Like {likeCount > 0 ? `(${likeCount})` : ""}</span>
          </button>
          <button
            onClick={handleReply}
            className="inline-flex items-center gap-1 text-[11px] text-[var(--text-5)] hover:text-teal-400 transition-colors"
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 14L4 9L9 4"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M20 20v-3a8 8 0 0 0-8-8H4"
              />
            </svg>
            <span>Reply</span>
          </button>
        </div>
        {showLoginHint && (
          <div className="mt-2 ml-1 flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--bd-normal)] text-xs text-[var(--text-3)]">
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
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
            <span>Vui lÃ²ng</span>
            <Link
              to="/login"
              className="text-teal-400 hover:text-teal-300 font-semibold transition-colors"
            >
              Ä‘Äƒng nháº­p
            </Link>
            <span>
              {showLoginHint === "like" ? "Ä‘á»ƒ thÃ­ch." : "Ä‘á»ƒ tráº£ lá»i."}
            </span>
            <button
              onClick={() => setShowLoginHint(null)}
              className="ml-auto text-[var(--text-5)] hover:text-[var(--text-3)] leading-none"
            >
              âœ•
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// â”€â”€ Related posts â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function RelatedPosts({ posts, currentId, onPrefetch }) {
  const related = (posts ?? []).filter((p) => p.id !== currentId).slice(0, 3);
  if (!related.length) return null;
  return (
    <div className="mt-12 pt-8 border-t border-[var(--bd-subtle)]">
      <h2 className="text-lg font-bold text-[var(--text-1)] mb-5">
        More Articles
      </h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {related.map((p) => {
          const grad = getGradient(p.id ?? "");
          return (
            <Link
              key={p.id}
              to={`/blog/${p.id}`}
              onMouseEnter={() => onPrefetch?.(p.id)}
              onFocus={() => onPrefetch?.(p.id)}
              className="group rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--bd-strong)] p-4 transition-all duration-200"
            >
              {p.thumbnailUrl ? (
                <img
                  src={p.thumbnailUrl}
                  alt={p.title}
                  className="w-full h-[72px] rounded-lg object-cover mb-3 opacity-80 group-hover:opacity-100 transition-opacity"
                />
              ) : (
                <div
                  className={`w-full h-[72px] rounded-lg bg-gradient-to-br ${grad} mb-3 opacity-70 group-hover:opacity-100 transition-opacity`}
                />
              )}
              {p.categoryName && (
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--bg-card-hover)] border border-[var(--bd-subtle)] text-teal-400 mb-2 inline-block">
                  {p.categoryName}
                </span>
              )}
              <h3 className="text-[13px] font-semibold text-[var(--text-2)] group-hover:text-[var(--text-1)] leading-snug line-clamp-2 mb-2 transition-colors">
                {p.title}
              </h3>
              <p className="text-[11px] text-[var(--text-4)]">
                {timeAgo(p.publishedAt)}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// â”€â”€ Main BlogPost page â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function BlogPost() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLang();
  const { isAuthenticated, accessToken, user } = useAuth();

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(0);
  const [commentCount, setCommentCount] = useState(0);
  const [bookmarked, setBookmarked] = useState(null);
  const [authorStats, setAuthorStats] = useState(null);
  const [comment, setComment] = useState("");
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyComment, setReplyComment] = useState("");
  const [comments, setComments] = useState([]);
  const [apiComments, setApiComments] = useState([]);
  const [tags, setTags] = useState([]);
  const [shareToast, setShareToast] = useState(false);
  const [authToast, setAuthToast] = useState(false);
  const [activeHeading, setActiveHeading] = useState("");
  const [relatedPosts, setRelatedPosts] = useState([]);
  const [likeLoading, setLikeLoading] = useState(false);
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [commentError, setCommentError] = useState("");
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const [bookmarkStatusLoading, setBookmarkStatusLoading] = useState(false);
  const bookmarkRequestSeqRef = useRef(0);
  const focusCommentId = useMemo(() => {
    const q = new URLSearchParams(location.search);
    return q.get("commentId") || null;
  }, [location.search]);
  const focusParentCommentId = useMemo(() => {
    const q = new URLSearchParams(location.search);
    return q.get("parentCommentId") || null;
  }, [location.search]);

  // Fetch post on id change
  useEffect(() => {
    setLoading(true);
    setError("");
    setArticle(null);
    setLikes(0);
    setLiked(false);
    setCommentCount(0);
    setApiComments([]);
    setComments([]);
    setTags([]);
    setAuthorStats(null);
    const cachedBookmark = getCachedPostBookmarkStatus(id, accessToken);
    if (cachedBookmark) {
      setBookmarked(Boolean(cachedBookmark.following));
    } else {
      setBookmarked(null);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    getPost(id)
      .then((data) => {
        const mapped = mapPost(data);
        setArticle(mapped);
        const authorUsername =
          data?.author?.username ??
          data?.authorUsername ??
          data?.author ??
          null;
        if (typeof authorUsername === "string" && authorUsername.trim()) {
          getAuthorPublic(authorUsername)
            .then(setAuthorStats)
            .catch(() => {});
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
    getPostLikesCount(id)
      .then((count) => setLikes(count))
      .catch(() => {});
    getPostCommentsCount(id)
      .then((count) => setCommentCount(count))
      .catch(() => {});
    getPostComments(id)
      .then((data) => {
        const mapped = (data ?? [])
          .map((c) => ({
            id: c.id,
            postId: c.postId ?? id,
            parentId: c.parentId ?? null,
            author: c.authorUsername ?? c.author?.username ?? "Anonymous",
            authorAvatarUrl: c.authorAvatarUrl ?? null,
            initials: getInitials(c.authorUsername ?? c.author?.username ?? "?"),
            gradient: getGradient(
              c.authorUsername ?? c.author?.username ?? c.id ?? "",
            ),
            createdAt: c.createdAt ?? null,
            timeAgo: timeAgo(c.createdAt),
            text: c.content ?? "",
            likeCount: Number(c.likeCount ?? 0),
            likedByMe: Boolean(c.likedByMe),
            moderationNote: c.moderationNote ?? null,
          }))
          .sort(
            (a, b) =>
              new Date(b.createdAt || 0).getTime() -
              new Date(a.createdAt || 0).getTime(),
          );
        setApiComments(mapped);
      })
      .catch(() => {});
    getPosts({ limit: 7 })
      .then(setRelatedPosts)
      .catch(() => {});
    getPostTags(id)
      .then(setTags)
      .catch(() => {});
  }, [id, accessToken]);

  // Load like status when user is authenticated
  useEffect(() => {
    if (!id || !isAuthenticated || !accessToken) return;
    getLikeStatus(id, accessToken)
      .then((data) => {
        setLiked(data.liked);
        setLikes(data.likeCount);
      })
      .catch(() => {});
  }, [id, isAuthenticated, accessToken]);

  useEffect(() => {
    let isActive = true;
    const requestSeq = ++bookmarkRequestSeqRef.current;

    if (!id) return;
    if (!isAuthenticated || !accessToken) {
      setBookmarked(false);
      setBookmarkStatusLoading(false);
      return;
    }
    const cachedBookmark = getCachedPostBookmarkStatus(id, accessToken);
    if (cachedBookmark) {
      setBookmarked(Boolean(cachedBookmark.following));
      setBookmarkStatusLoading(false);
      return;
    }
    setBookmarkStatusLoading(true);
    getPostBookmarkStatus(id, accessToken)
      .then((data) => {
        if (!isActive || requestSeq !== bookmarkRequestSeqRef.current) return;
        setBookmarked(Boolean(data?.following));
      })
      .catch(() => {})
      .finally(() => {
        if (!isActive || requestSeq !== bookmarkRequestSeqRef.current) return;
        setBookmarkStatusLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [id, isAuthenticated, accessToken]);

  // Track active heading in TOC
  useEffect(() => {
    if (!article) return;
    const headingIds = article.content
      .filter((b) => b.type === "h2" || b.type === "h3")
      .map((b) => b.id);
    if (!headingIds.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible) setActiveHeading(visible.target.id);
      },
      { rootMargin: "-20% 0% -70% 0%" },
    );
    headingIds.forEach((hId) => {
      const el = document.getElementById(hId);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [article]);

  const prefetchPostDetail = useCallback(
    (postId) => {
      if (!postId) return;
      getPost(postId).catch(() => {});
      prefetchPostBookmarkStatus(postId, accessToken).catch(() => {});
    },
    [accessToken],
  );

  const mergedComments = useMemo(() => {
    const map = new Map();
    for (const c of apiComments) map.set(c.id, c);
    for (const c of comments) map.set(c.id, c);
    return Array.from(map.values()).sort(
      (a, b) =>
        new Date(b?.createdAt || 0).getTime() -
        new Date(a?.createdAt || 0).getTime(),
    );
  }, [apiComments, comments]);

  const commentIdSet = useMemo(
    () => new Set(mergedComments.map((c) => c.id)),
    [mergedComments],
  );

  const childrenByParent = useMemo(() => {
    const grouped = new Map();
    for (const c of mergedComments) {
      if (!c.parentId || !commentIdSet.has(c.parentId)) continue;
      if (!grouped.has(c.parentId)) grouped.set(c.parentId, []);
      grouped.get(c.parentId).push(c);
    }
    return grouped;
  }, [mergedComments, commentIdSet]);

  const topLevelComments = useMemo(
    () =>
      mergedComments.filter(
        (c) => !c.parentId || !commentIdSet.has(c.parentId),
      ),
    [mergedComments, commentIdSet],
  );
  const focusRootCommentId = useMemo(() => {
    if (focusParentCommentId && commentIdSet.has(focusParentCommentId)) {
      return focusParentCommentId;
    }
    if (!focusCommentId) return null;
    const focused = mergedComments.find((c) => String(c.id) === String(focusCommentId));
    if (!focused) return null;
    if (focused.parentId && commentIdSet.has(focused.parentId)) {
      return focused.parentId;
    }
    return focused.id;
  }, [focusCommentId, focusParentCommentId, mergedComments, commentIdSet]);

  const orderedTopLevelComments = useMemo(() => {
    if (!focusRootCommentId) return topLevelComments;
    const idx = topLevelComments.findIndex(
      (c) => String(c.id) === String(focusRootCommentId),
    );
    if (idx <= 0) return topLevelComments;
    const next = [...topLevelComments];
    const [focused] = next.splice(idx, 1);
    next.unshift(focused);
    return next;
  }, [topLevelComments, focusRootCommentId]);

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
  }, [focusCommentId, mergedComments.length]);

  // Loading skeleton
  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)] transition-colors duration-300">
        <Sidebar />
        <main
          className="min-h-screen animate-pulse"
          style={{ marginLeft: "var(--sidebar-width, 220px)" }}
        >
          <div className="h-[57px] border-b border-[var(--bd-subtle)] bg-[var(--bg-topbar)]" />
          <div className="h-[220px] bg-[var(--bd-normal)] opacity-30" />
          <div className="max-w-4xl mx-auto px-6 py-10 space-y-4">
            <div className="h-3.5 bg-[var(--bd-normal)] rounded w-3/4" />
            <div className="h-3.5 bg-[var(--bd-normal)] rounded w-full" />
            <div className="h-3.5 bg-[var(--bd-normal)] rounded w-5/6" />
            <div className="h-3.5 bg-[var(--bd-normal)] rounded w-2/3" />
            <div className="mt-6 h-3.5 bg-[var(--bd-normal)] rounded w-full" />
            <div className="h-3.5 bg-[var(--bd-normal)] rounded w-4/5" />
          </div>
        </main>
      </div>
    );
  }

  // Error / not found
  if (error || !article) {
    const isServerError =
      error?.includes("json") ||
      error?.includes("Failed to fetch") ||
      error?.includes("NetworkError");
    return (
      <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)] transition-colors duration-300">
        <Sidebar />
        <main
          className="flex flex-col items-center justify-center min-h-screen gap-4"
          style={{ marginLeft: "var(--sidebar-width, 220px)" }}
        >
          {isServerError ? (
            <>
              <svg
                className="w-12 h-12 text-red-400/70"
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
              <p className="text-base font-semibold text-red-400">
                KhÃ´ng thá»ƒ káº¿t ná»‘i tá»›i server
              </p>
              <button
                onClick={() => window.location.reload()}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors"
              >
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
                    d="M4 4v5h.582M20 20v-5h-.581M4.582 9A8 8 0 0120 15m-.582-6A8 8 0 014 9"
                  />
                </svg>
                Thá»­ láº¡i
              </button>
            </>
          ) : (
            <>
              <p className="text-6xl font-black text-[var(--text-2)]">404</p>
              <p className="text-[var(--text-3)] text-lg">
                {error || "Article not found"}
              </p>
            </>
          )}
          <Link
            to="/"
            className="flex items-center gap-2 text-sm text-teal-400 hover:text-teal-300 transition-colors"
          >
            <IcArrowLeft /> Back to Home
          </Link>
        </main>
      </div>
    );
  }

  function toggleLike() {
    if (!isAuthenticated) {
      setAuthToast(true);
      setTimeout(() => setAuthToast(false), 3000);
      return;
    }
    if (likeLoading) return;
    // Optimistic update
    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikes((n) => (wasLiked ? n - 1 : n + 1));
    setLikeLoading(true);
    const action = wasLiked ? unlikePost : likePost;
    action(id, accessToken)
      .then((data) => {
        setLiked(data.liked);
        setLikes(data.likeCount);
      })
      .catch(() => {
        // Revert optimistic update on error
        setLiked(wasLiked);
        setLikes((n) => (wasLiked ? n + 1 : n - 1));
      })
      .finally(() => setLikeLoading(false));
  }

  function handleShare() {
    navigator.clipboard.writeText(window.location.href).catch(() => {});
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2500);
  }

  function handleBookmark() {
    if (!isAuthenticated || !accessToken) {
      setAuthToast(true);
      setTimeout(() => setAuthToast(false), 3000);
      return;
    }
    if (bookmarkLoading) return;
    const requestSeq = ++bookmarkRequestSeqRef.current;
    const wasBookmarked = Boolean(bookmarked);
    setBookmarked(!wasBookmarked);
    setBookmarkLoading(true);
    const action = wasBookmarked ? unbookmarkPost : bookmarkPost;
    action(id, accessToken)
      .then((data) => {
        if (requestSeq !== bookmarkRequestSeqRef.current) return;
        setBookmarked(Boolean(data?.following));
      })
      .catch(() => {
        if (requestSeq !== bookmarkRequestSeqRef.current) return;
        setBookmarked(wasBookmarked);
      })
      .finally(() => {
        if (requestSeq !== bookmarkRequestSeqRef.current) return;
        setBookmarkLoading(false);
      });
  }

  async function submitComment(e) {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    const trimmed = comment.trim();
    if (!trimmed) return;
    setCommentSubmitting(true);
    setCommentError("");
    try {
      const data = await addComment(id, trimmed, accessToken, null);
      const newComment = {
        id: data.id,
        postId: data.postId ?? id,
        author: data.authorUsername ?? user?.username ?? "You",
        authorAvatarUrl: data.authorAvatarUrl ?? user?.avatarUrl ?? null,
        initials: getInitials(data.authorUsername ?? user?.username ?? "Y"),
        gradient: getGradient(data.authorUsername ?? user?.username ?? "Y"),
        createdAt: data.createdAt ?? new Date().toISOString(),
        timeAgo: "Just now",
        text: data.content ?? trimmed,
        parentId: data.parentId ?? null,
        likeCount: Number(data.likeCount ?? 0),
        likedByMe: Boolean(data.likedByMe),
        moderationNote: data.moderationNote ?? null,
      };
      setComments((prev) => [newComment, ...prev]);
      setComment("");
      setCommentCount((n) => n + 1);
    } catch (err) {
      setCommentError(
        err.message || "KhÃ´ng thá»ƒ Ä‘Äƒng bÃ¬nh luáº­n. Vui lÃ²ng thá»­ láº¡i.",
      );
    } finally {
      setCommentSubmitting(false);
    }
  }

  async function submitReply(e, parentComment) {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    const trimmed = replyComment.trim();
    if (!trimmed || !parentComment?.id) return;

    setReplySubmitting(true);
    setCommentError("");
    try {
      const data = await addComment(id, trimmed, accessToken, parentComment.id);
      const newComment = {
        id: data.id,
        postId: data.postId ?? id,
        author: data.authorUsername ?? user?.username ?? "You",
        authorAvatarUrl: data.authorAvatarUrl ?? user?.avatarUrl ?? null,
        initials: getInitials(data.authorUsername ?? user?.username ?? "Y"),
        gradient: getGradient(data.authorUsername ?? user?.username ?? "Y"),
        createdAt: data.createdAt ?? new Date().toISOString(),
        timeAgo: "Just now",
        text: data.content ?? trimmed,
        parentId: data.parentId ?? parentComment.id,
        likeCount: Number(data.likeCount ?? 0),
        likedByMe: Boolean(data.likedByMe),
        moderationNote: data.moderationNote ?? null,
      };
      setComments((prev) => [newComment, ...prev]);
      setReplyComment("");
      setReplyTarget(null);
      setCommentCount((n) => n + 1);
    } catch (err) {
      setCommentError(err.message || "Khong the dang phan hoi. Vui long thu lai.");
    } finally {
      setReplySubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)] transition-colors duration-300">
      {/* Auth toast */}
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
            d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25-2.25v6.75a2.25 2.25 0 002.25 2.25z"
          />
        </svg>
        <span>{t("login.unauthorized")}</span>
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

      {/* Blobs */}
      <div className="blob blob1" />
      <div className="blob blob2" />

      <Sidebar />

      <main
        className="min-h-screen"
        style={{ marginLeft: "var(--sidebar-width, 220px)" }}
      >
        {/* â”€â”€ Top bar â”€â”€ */}
        <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-3 border-b border-[var(--bd-subtle)] bg-[var(--bg-topbar)] backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0 text-sm">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-1.5 text-[var(--text-3)] hover:text-[var(--text-1)] transition-colors flex-shrink-0"
            >
              <IcArrowLeft />
              <span>Back</span>
            </button>
            <span className="text-[var(--text-5)] flex-shrink-0">/</span>
            <Link
              to="/"
              className="text-[var(--text-4)] hover:text-[var(--text-2)] transition-colors flex-shrink-0"
            >
              Home
            </Link>
            <span className="text-[var(--text-5)] flex-shrink-0">/</span>
            <span className="text-[var(--text-3)] truncate text-xs">
              {article.title}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 ml-4">
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[var(--text-3)] border border-[var(--bd-normal)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition-all"
            >
              <IcShare />
              <span>{shareToast ? "Copied!" : "Share"}</span>
            </button>
            <button
              onClick={handleBookmark}
              disabled={bookmarkLoading}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition-all disabled:opacity-60 ${
                bookmarked === true
                  ? "bg-teal-500/20 border-teal-500/40 text-teal-300"
                  : "text-[var(--text-3)] border-[var(--bd-normal)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)]"
              }`}
            >
              <IcBookmark filled={Boolean(bookmarked)} />
              <span>
                {bookmarked === true ? "Saved" : "Save"}
              </span>
            </button>
          </div>
        </header>

        {/* â”€â”€ Hero banner â”€â”€ */}
        <div
          className={`relative overflow-hidden bg-gradient-to-br ${article.gradient}`}
        >
          <div className="absolute inset-0 bg-black/55" />
          {/* Decorative grid */}
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg,transparent,transparent 39px,white 39px,white 40px),repeating-linear-gradient(90deg,transparent,transparent 39px,white 39px,white 40px)",
            }}
          />
          <div className="relative z-10 max-w-4xl mx-auto px-8 py-14">
            {/* Tags */}
            <div className="flex flex-wrap gap-2 mb-5">
              {tags.map((tag) => (
                <Link
                  key={tag.id}
                  to={`/tags/${encodeURIComponent(tag.slug)}?tab=articles`}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold bg-white/15 text-white border border-white/25 backdrop-blur-sm hover:bg-white/25 transition-colors"
                >
                  {tag.name}
                </Link>
              ))}
            </div>
            {/* Title */}
            <h1 className="text-3xl font-bold text-white leading-tight mb-6 max-w-2xl">
              {article.title}
            </h1>
            {/* Meta */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              {/* Author avatar */}
              <div className="flex items-center gap-2.5">
                {article.authorAvatarUrl ? (
                  <img
                    src={article.authorAvatarUrl}
                    alt={article.author}
                    className="w-9 h-9 rounded-full object-cover border border-white/30 flex-shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-white/20 border border-white/30 flex items-center justify-center text-[12px] font-bold text-white">
                    {article.initials}
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold text-white leading-tight">
                    {article.author}
                  </p>
                  <p className="text-[11px] text-white/55 leading-tight">
                    {article.role}
                  </p>
                </div>
              </div>
              <span className="text-white/25 hidden sm:block">|</span>
              <div className="flex items-center gap-1.5 text-white/65 text-xs">
                <IcClock />
                <span>{article.readTime} read</span>
              </div>
              <div className="flex items-center gap-1.5 text-white/65 text-xs">
                <IcCalendar />
                <span>{article.publishDate}</span>
              </div>
              <div className="flex items-center gap-3 ml-auto">
                <div className="flex items-center gap-1.5 text-white/65 text-xs">
                  <IcHeart filled={false} />
                  <span>{likes}</span>
                </div>
                <div className="flex items-center gap-1.5 text-white/65 text-xs">
                  <IcComment />
                  <span>{commentCount + comments.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* â”€â”€ Body â”€â”€ */}
        <div className="max-w-4xl mx-auto px-6 py-10">
          <div className="grid lg:grid-cols-[1fr_272px] gap-10">
            {/* Article content */}
            <article className="min-w-0">
              {/* Excerpt / lead */}
              <p className="text-base text-[var(--text-2)] leading-8 mb-7 pb-7 border-b border-[var(--bd-subtle)] font-medium">
                {article.excerpt}
              </p>

              {/* Content blocks */}
              {article.content.map((block, i) => (
                <ContentBlock key={i} block={block} />
              ))}

              {/* Reactions bar */}
              <div className="mt-10 pt-6 border-t border-[var(--bd-subtle)] flex flex-wrap items-center gap-3">
                <button
                  onClick={toggleLike}
                  disabled={likeLoading}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all duration-200 disabled:opacity-60 ${
                    liked
                      ? "bg-rose-500/15 border-rose-500/35 text-rose-400"
                      : "bg-[var(--bg-card)] border-[var(--bd-normal)] text-[var(--text-3)] hover:bg-[var(--bg-card-hover)]"
                  }`}
                >
                  <IcHeart filled={liked} />
                  <span>{likes} Likes</span>
                </button>
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] text-[var(--text-3)] text-sm">
                  <IcComment />
                  <span>{commentCount + comments.length} Comments</span>
                </div>
                <button
                  onClick={handleBookmark}
                  disabled={bookmarkLoading}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all duration-200 disabled:opacity-60 ${
                    bookmarked === true
                      ? "bg-teal-500/15 border-teal-500/35 text-teal-400"
                      : "bg-[var(--bg-card)] border-[var(--bd-normal)] text-[var(--text-3)] hover:bg-[var(--bg-card-hover)]"
                  }`}
                >
                  <IcBookmark filled={Boolean(bookmarked)} />
                  <span>
                    {bookmarked === true ? "Saved" : "Save"}
                  </span>
                </button>
                <div className="flex-1" />
                <button
                  onClick={handleShare}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] text-[var(--text-3)] hover:bg-[var(--bg-card-hover)] text-sm transition-all"
                >
                  <IcShare />
                  <span>{shareToast ? "Link Copied!" : "Share"}</span>
                </button>
              </div>
            </article>

            {/* Sticky sidebar */}
            <aside className="hidden lg:block">
              <div className="sticky top-[60px] space-y-4">
                {/* TOC */}
                <TableOfContents
                  blocks={article.content}
                  activeId={activeHeading}
                />

                {/* Author card */}
                <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-4">
                  <p className="text-[10px] font-bold text-[var(--text-5)] uppercase tracking-widest mb-3">
                    Author
                  </p>
                  <div className="flex items-center gap-3 mb-3">
                    {article.authorAvatarUrl ? (
                      <img
                        src={article.authorAvatarUrl}
                        alt={article.author}
                        className="w-11 h-11 rounded-full object-cover flex-shrink-0"
                      />
                    ) : (
                      <div
                        className={`w-11 h-11 rounded-full bg-gradient-to-br ${article.gradient} flex items-center justify-center text-[13px] font-bold text-white flex-shrink-0`}
                      >
                        {article.initials}
                      </div>
                    )}
                    <div>
                      <Link
                        to={`/author/${article.author}`}
                        className="text-sm font-semibold text-[var(--text-1)] leading-tight hover:text-teal-400 transition-colors"
                      >
                        {article.author}
                      </Link>
                      <p className="text-xs text-[var(--text-4)] leading-tight mt-0.5">
                        {article.role}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pt-3 border-t border-[var(--bd-subtle)] text-[11px] text-[var(--text-4)]">
                    <div className="flex items-center gap-1">
                      <IcHeart filled={false} />
                      <span>{authorStats?.totalLikes ?? "â€”"} likes</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <IcComment />
                      <span>{authorStats?.totalComments ?? "â€”"} comments</span>
                    </div>
                  </div>
                </div>

                {/* Tags */}
                <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-4">
                  <p className="text-[10px] font-bold text-[var(--text-5)] uppercase tracking-widest mb-3">
                    Tags
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <Link
                        key={tag.id}
                        to={`/tags/${encodeURIComponent(tag.slug)}?tab=articles`}
                        className="px-2.5 py-1 rounded-full text-xs bg-[var(--bg-card-hover)] border border-[var(--bd-normal)] text-[var(--text-3)] hover:text-teal-400 hover:border-teal-500/40 transition-colors"
                      >
                        {tag.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </aside>
          </div>

          {/* â”€â”€ Comments â”€â”€ */}
          <div className="mt-12">
            <h2 className="text-lg font-bold text-[var(--text-1)] mb-6 flex items-center gap-2">
              Comments
              <span className="text-[var(--text-5)] font-normal text-sm">
                ({commentCount + comments.length})
              </span>
            </h2>

            {/* Write comment */}
            {isAuthenticated ? (
              <form onSubmit={submitComment} className="mb-8">
                <div className="flex gap-3">
                  {user?.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.username}
                      className="w-8 h-8 rounded-full object-cover flex-shrink-0 mt-1"
                    />
                  ) : (
                    <div
                      className={`w-8 h-8 rounded-full bg-gradient-to-br ${getGradient(user?.username ?? "Y")} flex-shrink-0 flex items-center justify-center text-[11px] font-bold text-white mt-1`}
                    >
                      {getInitials(user?.username ?? "Y")}
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="flex items-end gap-2">
                      <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Share your thoughts..."
                        rows={1}
                        className="flex-1 min-h-[40px] max-h-28 rounded-xl bg-[var(--bg-card)] border border-[var(--bd-input)] px-4 py-2.5 text-sm text-[var(--text-1)] placeholder-[var(--text-4)] outline-none resize-none transition-all focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30"
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            submitComment(e);
                          }
                        }}
                      />
                      <button
                        type="submit"
                        aria-label="Post comment"
                        disabled={!comment.trim() || commentSubmitting}
                        className="h-10 w-10 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-teal-500 text-white disabled:opacity-40 hover:opacity-90 active:scale-[0.97] transition-all"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M22 2L11 13" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M22 2L15 22L11 13L2 9L22 2Z" />
                        </svg>
                      </button>
                    </div>
                    {commentError && (
                      <p className="mt-1.5 text-[11px] text-rose-400">
                        {commentError}
                      </p>
                    )}
                    <div className="mt-1 text-[11px] text-[var(--text-5)]">
                      Enter to post, Shift + Enter for new line
                    </div>
                  </div>
                </div>
              </form>
            ) : (
              <div className="mb-8 flex items-center gap-4 px-5 py-4 rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)]">
                <div className="w-9 h-9 rounded-full bg-[var(--bg-card-hover)] border border-[var(--bd-normal)] flex items-center justify-center flex-shrink-0">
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
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                </div>
                <p className="text-sm text-[var(--text-3)] flex-1">
                  <Link
                    to="/login"
                    className="text-teal-400 hover:text-teal-300 font-semibold transition-colors"
                  >
                    {t("home.nav.signIn")}
                  </Link>{" "}
                  {t("blogPost.signInToJoinDiscussion")}
                </p>
                <Link
                  to="/login"
                  className="flex-shrink-0 px-4 py-2 rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 text-white text-sm font-semibold hover:opacity-90 transition-all"
                >
                  {t("home.nav.signIn")}
                </Link>
              </div>
            )}

            {/* Comment list */}
            <div className="space-y-5">
              {orderedTopLevelComments.map((c) => (
                <div
                  key={`root-${c.id}`}
                  data-comment-id={c.id}
                  className={`space-y-2 transition-colors ${
                    String(c.id) === String(focusRootCommentId)
                      ? "bg-teal-500/[0.05] border-l-2 border-teal-400/60 pl-2"
                      : ""
                  }`}
                >
                  <CommentCard
                    comment={c}
                    onReply={(target) => {
                      setReplyTarget({
                        id: target.id,
                        author: target.author || target.authorUsername || "user",
                      });
                      setReplyComment("");
                    }}
                  />

                  {(() => {
                    const childComments = (childrenByParent.get(c.id) ?? [])
                      .slice()
                      .sort((a, b) => {
                        if (!focusCommentId) return 0;
                        if (String(a.id) === String(focusCommentId)) return -1;
                        if (String(b.id) === String(focusCommentId)) return 1;
                        return 0;
                      });
                    const hasReplyEditor = replyTarget?.id === c.id;
                    if (!hasReplyEditor && childComments.length === 0) return null;

                    return (
                      <div className="relative mt-1 ml-4">
                        {hasReplyEditor ? (
                          <div className="relative pl-6 mb-2">
                            <div className="absolute left-0 -top-24 h-[104px] w-px bg-white/30" />
                            <svg
                              className="absolute left-0 top-0 w-5 h-5 text-white/30"
                              viewBox="0 0 20 20"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d="M1 0 V11 Q1 16 6 16 H16"
                                stroke="currentColor"
                                strokeWidth="1.25"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <form onSubmit={(e) => submitReply(e, c)} className="py-1">
                              <div className="mb-2 flex items-center gap-2 text-[11px] text-teal-300">
                                <span className="truncate">
                                  Replying to @{replyTarget.author}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setReplyTarget(null)}
                                  className="ml-auto text-[var(--text-4)] hover:text-[var(--text-2)]"
                                >
                                  Cancel
                                </button>
                              </div>
                              <div className="flex items-end gap-2">
                                <textarea
                                  value={replyComment}
                                  onChange={(e) => setReplyComment(e.target.value)}
                                  placeholder="Write a reply..."
                                  rows={1}
                                  className="flex-1 min-h-[36px] max-h-24 rounded-lg bg-[var(--bg-card)] border border-[var(--bd-input)] px-3 py-2 text-sm text-[var(--text-1)] placeholder-[var(--text-4)] outline-none resize-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30"
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" && !e.shiftKey) {
                                      e.preventDefault();
                                      submitReply(e, c);
                                    }
                                  }}
                                />
                                <button
                                  type="submit"
                                  aria-label="Reply"
                                  disabled={!replyComment.trim() || replySubmitting}
                                  className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 text-white disabled:opacity-40 hover:opacity-90 transition-all"
                                >
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M22 2L11 13" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M22 2L15 22L11 13L2 9L22 2Z" />
                                  </svg>
                                </button>
                              </div>
                            </form>
                          </div>
                        ) : null}

                        {childComments.map((child, idx) => (
                          <div
                            key={`child-${child.id}`}
                            data-comment-id={child.id}
                            className={`relative pl-6 transition-colors ${
                              String(child.id) === String(focusCommentId)
                                ? "bg-teal-500/[0.05]"
                                : ""
                            }`}
                          >
                            {idx === 0 && !hasReplyEditor ? (
                              <div className="absolute left-0 -top-24 h-[104px] w-px bg-white/30" />
                            ) : null}
                            <svg
                              className="absolute left-0 top-0 w-5 h-5 text-white/30"
                              viewBox="0 0 20 20"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d="M1 0 V11 Q1 16 6 16 H16"
                                stroke="currentColor"
                                strokeWidth="1.25"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <CommentCard
                              comment={child}
                              onReply={(target) => {
                                setReplyTarget({
                                  id: target.id,
                                  author: target.author || target.authorUsername || "user",
                                });
                                setReplyComment("");
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              ))}
              {orderedTopLevelComments.length === 0 && (
                <p className="text-center text-sm text-[var(--text-4)] py-10 border border-dashed border-[var(--bd-normal)] rounded-xl">
                  Be the first to share your thoughts!
                </p>
              )}
            </div>
          </div>

          {/* â”€â”€ Related posts â”€â”€ */}
          <RelatedPosts
            posts={relatedPosts}
            currentId={article.id}
            onPrefetch={prefetchPostDetail}
          />
        </div>
      </main>
    </div>
  );
}
