import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LanguageContext";
import { ARTICLES } from "../data/articles";
import { RBACProvider, useRBAC } from "../context/RBACContext";
import { getUnreadNotificationCount } from "../services/notificationService";
import {
  getAdminComments,
  getManagementPostsByStatus,
} from "../services/adminService";
import OverviewPage from "./admin/OverviewPage";
import AdminUsersApiPage from "./admin/AdminUsersApiPage";
import AdminPostsApiPage from "./admin/AdminPostsApiPage";
import AdminCommentsApiPage from "./admin/AdminCommentsApiPage";
import AdminTaxonomyApiPage from "./admin/AdminTaxonomyApiPage";
import AdminAiModerationApiPage from "./admin/AdminAiModerationApiPage";
import RolesApiPage from "./admin/RolesApiPage";
import PermissionsApiPage from "./admin/PermissionsApiPage";

// ─────────────────────────────────────────────────────────────────────────────
// Mock data
// ─────────────────────────────────────────────────────────────────────────────
const MOCK_USERS = [
  {
    id: 1,
    name: "Minh Tuấn",
    initials: "MT",
    email: "minhtuan@thinkflow.io",
    role: "author",
    status: "active",
    joined: "Jan 12, 2026",
    posts: 14,
    gradient: "from-violet-600 to-indigo-700",
  },
  {
    id: 2,
    name: "Lan Anh",
    initials: "LA",
    email: "lananh@thinkflow.io",
    role: "author",
    status: "active",
    joined: "Feb 3, 2026",
    posts: 8,
    gradient: "from-teal-500 to-cyan-600",
  },
  {
    id: 3,
    name: "Hoàng Nam",
    initials: "HN",
    email: "hoangnam@thinkflow.io",
    role: "editor",
    status: "active",
    joined: "Dec 20, 2025",
    posts: 22,
    gradient: "from-pink-500 to-rose-600",
  },
  {
    id: 4,
    name: "Phúc Nguyên",
    initials: "PN",
    email: "phucnguyen@thinkflow.io",
    role: "author",
    status: "banned",
    joined: "Mar 1, 2026",
    posts: 5,
    gradient: "from-amber-500 to-orange-600",
  },
  {
    id: 5,
    name: "Thu Hà",
    initials: "TH",
    email: "thuha@thinkflow.io",
    role: "author",
    status: "active",
    joined: "Mar 15, 2026",
    posts: 9,
    gradient: "from-emerald-500 to-green-600",
  },
  {
    id: 6,
    name: "Đức Anh",
    initials: "ĐA",
    email: "ducanh@thinkflow.io",
    role: "editor",
    status: "pending",
    joined: "Apr 1, 2026",
    posts: 11,
    gradient: "from-blue-500 to-sky-600",
  },
  {
    id: 7,
    name: "Mai Linh",
    initials: "ML",
    email: "mailinh@thinkflow.io",
    role: "author",
    status: "active",
    joined: "Apr 2, 2026",
    posts: 2,
    gradient: "from-fuchsia-500 to-purple-600",
  },
  {
    id: 8,
    name: "Quốc Bảo",
    initials: "QB",
    email: "quocbao@thinkflow.io",
    role: "author",
    status: "active",
    joined: "Apr 3, 2026",
    posts: 1,
    gradient: "from-lime-500 to-green-500",
  },
];

const MOCK_COMMENTS = [
  {
    id: 1,
    author: "Lan Anh",
    initials: "LA",
    gradient: "from-teal-500 to-cyan-600",
    post: "Building Scalable APIs with Node.js and GraphQL",
    text: "Excellent article! The DataLoader tip alone saved us from a major N+1 problem.",
    time: "2h ago",
    status: "approved",
  },
  {
    id: 2,
    author: "Hoàng Nam",
    initials: "HN",
    gradient: "from-pink-500 to-rose-600",
    post: "Building Scalable APIs with Node.js and GraphQL",
    text: "Great intro. Would love a follow-up covering real-time subscriptions.",
    time: "1h ago",
    status: "approved",
  },
  {
    id: 3,
    author: "Phúc Nguyên",
    initials: "PN",
    gradient: "from-amber-500 to-orange-600",
    post: "Mastering Tailwind CSS: Tips and Tricks for 2026",
    text: "CVA changed how we build our design system completely.",
    time: "3h ago",
    status: "approved",
  },
  {
    id: 4,
    author: "Unknown",
    initials: "?",
    gradient: "from-red-500 to-rose-700",
    post: "React Server Components: A Deep Dive",
    text: "Buy cheap followers cheap followers DISCOUNT link below!!!",
    time: "30m ago",
    status: "flagged",
  },
  {
    id: 5,
    author: "Minh Tuấn",
    initials: "MT",
    gradient: "from-violet-600 to-indigo-700",
    post: "React Server Components: A Deep Dive",
    text: "The cache() deduplication trick is underrated. We eliminated React Query.",
    time: "20h ago",
    status: "approved",
  },
  {
    id: 6,
    author: "Thu Hà",
    initials: "TH",
    gradient: "from-emerald-500 to-green-600",
    post: "React Server Components: A Deep Dive",
    text: "Great explanation of the boundary concept.",
    time: "14h ago",
    status: "approved",
  },
  {
    id: 7,
    author: "Unknown",
    initials: "?",
    gradient: "from-red-500 to-rose-700",
    post: "The Future of AI in Software Development",
    text: "This is completely wrong, you don't know anything!!!",
    time: "5m ago",
    status: "flagged",
  },
  {
    id: 8,
    author: "Đức Anh",
    initials: "ĐA",
    gradient: "from-blue-500 to-sky-600",
    post: "Understanding Kubernetes Networking In Depth",
    text: "The Cilium Hubble tip is gold. Saved us hours of debugging.",
    time: "1d ago",
    status: "approved",
  },
];

const ACTIVITY_LOG = [
  {
    id: 1,
    type: "new_user",
    text: "New user registered: Mai Linh",
    time: "5m ago",
  },
  {
    id: 2,
    type: "flagged",
    text: "Comment flagged as spam on 'React Server Components'",
    time: "30m ago",
  },
  {
    id: 3,
    type: "new_post",
    text: "New post published by Minh Tuấn",
    time: "2h ago",
  },
  {
    id: 4,
    type: "user_banned",
    text: "User Phúc Nguyên was suspended",
    time: "5h ago",
  },
  {
    id: 5,
    type: "new_post",
    text: "New post published by Thu Hà",
    time: "1d ago",
  },
  {
    id: 6,
    type: "new_user",
    text: "New user registered: Quốc Bảo",
    time: "1d ago",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Taxonomy mock data
// ─────────────────────────────────────────────────────────────────────────────
const MOCK_CATEGORIES = [
  {
    id: 1,
    name: "React",
    slug: "react",
    description: "Articles about the React ecosystem",
    postCount: 3,
    color: "#38bdf8",
  },
  {
    id: 2,
    name: "Node.js",
    slug: "nodejs",
    description: "Server-side JavaScript with Node.js",
    postCount: 1,
    color: "#4ade80",
  },
  {
    id: 3,
    name: "CSS",
    slug: "css",
    description: "Styling, layouts, and design systems",
    postCount: 2,
    color: "#f472b6",
  },
  {
    id: 4,
    name: "DevOps",
    slug: "devops",
    description: "CI/CD, containers, and infrastructure",
    postCount: 1,
    color: "#fb923c",
  },
  {
    id: 5,
    name: "AI",
    slug: "ai",
    description: "Artificial intelligence in software development",
    postCount: 1,
    color: "#a78bfa",
  },
  {
    id: 6,
    name: "Uncategorised",
    slug: "uncategorised",
    description: "Posts not yet assigned a category",
    postCount: 0,
    color: "#6b7280",
  },
];

const MOCK_TAGS = [
  {
    id: 101,
    name: "GraphQL",
    slug: "graphql",
    description: "",
    postCount: 1,
    color: "#f43f5e",
  },
  {
    id: 102,
    name: "TypeScript",
    slug: "typescript",
    description: "",
    postCount: 2,
    color: "#3b82f6",
  },
  {
    id: 103,
    name: "Performance",
    slug: "performance",
    description: "",
    postCount: 3,
    color: "#eab308",
  },
  {
    id: 104,
    name: "Tailwind",
    slug: "tailwind",
    description: "",
    postCount: 2,
    color: "#06b6d4",
  },
  {
    id: 105,
    name: "Networking",
    slug: "networking",
    description: "",
    postCount: 1,
    color: "#22c55e",
  },
  {
    id: 106,
    name: "Kubernetes",
    slug: "kubernetes",
    description: "",
    postCount: 1,
    color: "#8b5cf6",
  },
  {
    id: 107,
    name: "LLM",
    slug: "llm",
    description: "",
    postCount: 1,
    color: "#ec4899",
  },
  {
    id: 108,
    name: "Copilot",
    slug: "copilot",
    description: "",
    postCount: 1,
    color: "#0ea5e9",
  },
];

// Sparkline mock data (7-day percentages of max)
const SPARKLINES = {
  views: [42, 58, 51, 73, 66, 88, 100],
  users: [30, 45, 40, 55, 70, 65, 100],
  posts: [20, 35, 60, 45, 55, 80, 100],
  comments: [50, 40, 65, 70, 55, 90, 100],
};

// ─────────────────────────────────────────────────────────────────────────────
// Icons
// ─────────────────────────────────────────────────────────────────────────────
const IcDashboard = () => (
  <svg
    className="w-4 h-4"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
  </svg>
);
const IcUsers = () => (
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
      d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 7a4 4 0 100 8 4 4 0 000-8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"
    />
  </svg>
);
const IcDoc = () => (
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
      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
    />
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
const IcView = () => (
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
      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
    />
  </svg>
);
const IcFlag = () => (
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
      d="M3 21V4m0 0l13 3-13 4V4z"
    />
  </svg>
);
const IcBan = () => (
  <svg
    className="w-3.5 h-3.5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <circle cx="12" cy="12" r="10" />
    <path strokeLinecap="round" d="M4.93 4.93l14.14 14.14" />
  </svg>
);
const IcTrash = () => (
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
      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M1 7h22M8 7V4a1 1 0 011-1h6a1 1 0 011 1v3"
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
const IcSearch = () => (
  <svg
    className="w-3.5 h-3.5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <circle cx="11" cy="11" r="8" />
    <path strokeLinecap="round" d="M21 21l-4.35-4.35" />
  </svg>
);
const IcTrend = () => (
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
      d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
    />
  </svg>
);
const IcHome = () => (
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
      d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
    />
  </svg>
);
const IcSettings = () => (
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
      d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
    />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const IcShield = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
    />
  </svg>
);
const IcSun = () => (
  <svg
    className="w-3.5 h-3.5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <circle cx="12" cy="12" r="5" />
    <path
      strokeLinecap="round"
      d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
    />
  </svg>
);
const IcMoon = () => (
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
      d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
    />
  </svg>
);
const IcTag = () => (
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
      d="M7 7h.01M3 3h8l9 9a2 2 0 010 2.828l-5.172 5.172a2 2 0 01-2.828 0L3 11V3z"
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
      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
    />
  </svg>
);
const IcPlus = () => (
  <svg
    className="w-3.5 h-3.5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2.5}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
  </svg>
);
const IcX = () => (
  <svg
    className="w-3.5 h-3.5"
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
);
const IcKey = () => (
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
      d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
    />
  </svg>
);
const IcRobot = () => (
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
      d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.693L5 14.5m14.8.8l1.402 1.402c1 1 .03 2.82-1.402 2.82H4.2c-1.432 0-2.402-1.82-1.402-2.82L4.2 15.3"
    />
  </svg>
);

// ─────────────────────────────────────────────────────────────────────────────
// Sparkline SVG
// ─────────────────────────────────────────────────────────────────────────────
function Sparkline({ data, color }) {
  const h = 36,
    w = 96,
    pts = data.length;
  const xs = data.map((_, i) => (i / (pts - 1)) * w);
  const ys = data.map((v) => h - (v / 100) * h);
  const path = xs
    .map((x, i) => `${i === 0 ? "M" : "L"}${x},${ys[i]}`)
    .join(" ");
  const area = `${path} L${w},${h} L0,${h} Z`;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      fill="none"
      className="w-full"
      style={{ height: 36 }}
    >
      <defs>
        <linearGradient id={`sg-${color}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#sg-${color})`} />
      <path
        d={path}
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Stat card
// ─────────────────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, sparkKey, color, icon }) {
  return (
    <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center`}
          style={{ background: `${color}22` }}
        >
          <span style={{ color }}>{icon}</span>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
          <IcTrend />
          <span>{sub}</span>
        </div>
      </div>
      <div>
        <p className="text-2xl font-black text-[var(--text-1)] leading-tight">
          {value}
        </p>
        <p className="text-[11px] text-[var(--text-4)] mt-0.5">{label}</p>
      </div>
      <Sparkline data={SPARKLINES[sparkKey]} color={color} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Status badge
// ─────────────────────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    active: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
    banned: "bg-red-500/15 text-red-400 border-red-500/25",
    pending: "bg-amber-500/15 text-amber-400 border-amber-500/25",
    approved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
    flagged: "bg-red-500/15 text-red-400 border-red-500/25",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${map[status] ?? "bg-white/10 text-white/50 border-white/15"}`}
    >
      {status}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Role badge
// ─────────────────────────────────────────────────────────────────────────────
function RoleBadge({ role }) {
  const map = {
    admin: "bg-violet-500/20 text-violet-300 border-violet-500/30",
    editor: "bg-teal-500/20 text-teal-300 border-teal-500/30",
    author: "bg-blue-500/15 text-blue-300 border-blue-500/25",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${map[role] ?? "bg-white/10 text-white/50 border-white/15"}`}
    >
      {role}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Activity dot
// ─────────────────────────────────────────────────────────────────────────────
function ActivityItem({ item }) {
  const styles = {
    new_user: { dot: "bg-teal-400", icon: "👤" },
    flagged: { dot: "bg-red-400", icon: "🚩" },
    new_post: { dot: "bg-violet-400", icon: "📝" },
    user_banned: { dot: "bg-amber-400", icon: "🔒" },
  };
  const s = styles[item.type] ?? { dot: "bg-gray-400", icon: "•" };
  return (
    <div className="flex items-start gap-3">
      <div className={`w-2 h-2 rounded-full ${s.dot} mt-[7px] flex-shrink-0`} />
      <div className="flex-1 min-w-0">
        <p className="text-[13px] text-[var(--text-2)] leading-snug">
          {item.text}
        </p>
        <p className="text-[11px] text-[var(--text-5)] mt-0.5">{item.time}</p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Overview tab
// ─────────────────────────────────────────────────────────────────────────────
function OverviewTab() {
  const totalLikes = ARTICLES.reduce((s, a) => s + a.likes, 0);
  const totalComments = ARTICLES.reduce((s, a) => s + a.comments, 0);

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Users"
          value="1,284"
          sub="+12% this week"
          sparkKey="users"
          color="#7c3aed"
          icon={<IcUsers />}
        />
        <StatCard
          label="Published Posts"
          value={String(ARTICLES.length)}
          sub="+3 today"
          sparkKey="posts"
          color="#2dd4bf"
          icon={<IcDoc />}
        />
        <StatCard
          label="Comments"
          value={String(totalComments)}
          sub="+18 today"
          sparkKey="comments"
          color="#f59e0b"
          icon={<IcComment />}
        />
        <StatCard
          label="Total Likes"
          value={String(totalLikes)}
          sub="+9% this week"
          sparkKey="views"
          color="#ec4899"
          icon={<IcView />}
        />
      </div>

      <div className="grid lg:grid-cols-[1fr_300px] gap-6">
        {/* Top Posts table */}
        <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--bd-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-1)]">
              Top Posts by Engagement
            </h2>
            <span className="text-[11px] text-[var(--text-5)]">
              Last 7 days
            </span>
          </div>
          <div className="divide-y divide-[var(--bd-subtle)]">
            {[...ARTICLES]
              .sort((a, b) => b.likes + b.comments - (a.likes + a.comments))
              .slice(0, 5)
              .map((art, idx) => (
                <div
                  key={art.id}
                  className="flex items-center gap-3 px-5 py-3.5 hover:bg-[var(--bg-card-hover)] transition-colors group"
                >
                  <span className="text-[11px] font-black text-[var(--text-5)] w-4 text-center">
                    {idx + 1}
                  </span>
                  <div
                    className={`w-8 h-8 rounded-lg bg-gradient-to-br ${art.gradient} flex-shrink-0 opacity-80`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-[var(--text-2)] group-hover:text-[var(--text-1)] truncate transition-colors">
                      {art.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-5)]">
                      {art.author} · {art.publishDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-[var(--text-4)] flex-shrink-0">
                    <span className="text-rose-400 font-semibold">
                      ♥ {art.likes}
                    </span>
                    <span>💬 {art.comments}</span>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Activity Feed */}
        <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--bd-subtle)]">
            <h2 className="text-sm font-bold text-[var(--text-1)]">
              Recent Activity
            </h2>
          </div>
          <div className="p-5 space-y-4">
            {ACTIVITY_LOG.map((item) => (
              <ActivityItem key={item.id} item={item} />
            ))}
          </div>
        </div>
      </div>

      {/* Flagged row */}
      {MOCK_COMMENTS.filter((c) => c.status === "flagged").length > 0 && (
        <div className="rounded-2xl border border-red-500/25 bg-red-500/5 p-5">
          <div className="flex items-center gap-2 mb-4">
            <IcFlag />
            <h2 className="text-sm font-bold text-red-400">
              {MOCK_COMMENTS.filter((c) => c.status === "flagged").length}{" "}
              Flagged Comments — Needs Review
            </h2>
          </div>
          <div className="space-y-3">
            {MOCK_COMMENTS.filter((c) => c.status === "flagged").map((c) => (
              <div
                key={c.id}
                className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-[var(--bg-card)] p-4"
              >
                <div
                  className={`w-7 h-7 rounded-full bg-gradient-to-br ${c.gradient} flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-white mt-0.5`}
                >
                  {c.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-[var(--text-3)] mb-1 truncate">
                    on <span className="text-[var(--text-2)]">{c.post}</span>
                  </p>
                  <p className="text-sm text-[var(--text-1)] leading-snug">
                    {c.text}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 hover:bg-emerald-500/25 transition-colors">
                    <IcCheck /> Approve
                  </button>
                  <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] bg-red-500/15 border border-red-500/25 text-red-400 hover:bg-red-500/25 transition-colors">
                    <IcTrash /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Users tab
// ─────────────────────────────────────────────────────────────────────────────
function UsersTab() {
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [users, setUsers] = useState(MOCK_USERS);

  const filtered = users.filter((u) => {
    const matchSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = filterRole === "all" || u.role === filterRole;
    const matchStatus = filterStatus === "all" || u.status === filterStatus;
    return matchSearch && matchRole && matchStatus;
  });

  function toggleBan(id) {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id
          ? { ...u, status: u.status === "banned" ? "active" : "banned" }
          : u,
      ),
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-4)]">
            <IcSearch />
          </span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users…"
            className="w-full pl-8 pr-4 py-2.5 rounded-xl text-sm bg-[var(--bg-card)] border border-[var(--bd-input)] text-[var(--text-1)] placeholder-[var(--text-4)] outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30 transition-all"
          />
        </div>
        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="px-3 py-2.5 rounded-xl text-sm bg-[var(--bg-card)] border border-[var(--bd-normal)] text-[var(--text-2)] outline-none cursor-pointer"
        >
          <option value="all">All roles</option>
          <option value="author">Author</option>
          <option value="editor">Editor</option>
          <option value="admin">Admin</option>
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2.5 rounded-xl text-sm bg-[var(--bg-card)] border border-[var(--bd-normal)] text-[var(--text-2)] outline-none cursor-pointer"
        >
          <option value="all">All status</option>
          <option value="active">Active</option>
          <option value="banned">Banned</option>
          <option value="pending">Pending</option>
        </select>
        <span className="text-[12px] text-[var(--text-5)]">
          {filtered.length} users
        </span>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--bd-subtle)] text-left">
                <th className="px-5 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  User
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Role
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Posts
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Joined
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--bd-subtle)]">
              {filtered.map((u) => (
                <tr
                  key={u.id}
                  className="hover:bg-[var(--bg-card-hover)] transition-colors group"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-full bg-gradient-to-br ${u.gradient} flex-shrink-0 flex items-center justify-center text-[11px] font-bold text-white`}
                      >
                        {u.initials}
                      </div>
                      <div>
                        <p className="font-semibold text-[var(--text-1)] text-[13px] leading-tight">
                          {u.name}
                        </p>
                        <p className="text-[11px] text-[var(--text-5)] leading-tight">
                          {u.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <RoleBadge role={u.role} />
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="px-4 py-3.5 text-[13px] text-[var(--text-3)]">
                    {u.posts}
                  </td>
                  <td className="px-4 py-3.5 text-[13px] text-[var(--text-4)]">
                    {u.joined}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => toggleBan(u.id)}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] border transition-all ${
                          u.status === "banned"
                            ? "bg-emerald-500/15 border-emerald-500/25 text-emerald-400 hover:bg-emerald-500/25"
                            : "bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20"
                        }`}
                      >
                        <IcBan />
                        {u.status === "banned" ? "Unban" : "Ban"}
                      </button>
                      <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors">
                        <IcTrash /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-[var(--text-5)]"
                  >
                    No users match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Posts tab
// ─────────────────────────────────────────────────────────────────────────────
function PostsTab() {
  const [search, setSearch] = useState("");
  const filtered = ARTICLES.filter(
    (a) =>
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.author.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-4)]">
            <IcSearch />
          </span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search posts…"
            className="w-full pl-8 pr-4 py-2.5 rounded-xl text-sm bg-[var(--bg-card)] border border-[var(--bd-input)] text-[var(--text-1)] placeholder-[var(--text-4)] outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30 transition-all"
          />
        </div>
        <span className="text-[12px] text-[var(--text-5)]">
          {filtered.length} posts
        </span>
      </div>

      <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--bd-subtle)] text-left">
                <th className="px-5 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Post
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Author
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Tags
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Engagement
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Published
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--bd-subtle)]">
              {filtered.map((a) => (
                <tr
                  key={a.id}
                  className="hover:bg-[var(--bg-card-hover)] transition-colors group"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-lg bg-gradient-to-br ${a.gradient} flex-shrink-0 opacity-80`}
                      />
                      <p className="font-medium text-[var(--text-2)] group-hover:text-[var(--text-1)] text-[13px] leading-snug max-w-[240px] transition-colors">
                        {a.title}
                      </p>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-[13px] text-[var(--text-3)]">
                    {a.author}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-1">
                      {a.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--bg-card-hover)] border border-[var(--bd-subtle)] text-[var(--text-4)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3 text-[12px]">
                      <span className="text-rose-400 font-semibold">
                        ♥ {a.likes}
                      </span>
                      <span className="text-[var(--text-4)]">
                        💬 {a.comments}
                      </span>
                      <span className="text-[var(--text-4)]">
                        🔖 {a.bookmarks}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-[13px] text-[var(--text-4)]">
                    {a.publishDate}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        to={`/blog/${a.id}`}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] bg-[var(--bg-card-hover)] border border-[var(--bd-normal)] text-[var(--text-3)] hover:text-[var(--text-1)] transition-colors"
                      >
                        <IcView /> View
                      </Link>
                      <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors">
                        <IcTrash /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-[var(--text-5)]"
                  >
                    No posts match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Comments tab
// ─────────────────────────────────────────────────────────────────────────────
function CommentsTab() {
  const [filter, setFilter] = useState("all");
  const [comments, setComments] = useState(MOCK_COMMENTS);

  const filtered =
    filter === "all" ? comments : comments.filter((c) => c.status === filter);

  function approve(id) {
    setComments((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: "approved" } : c)),
    );
  }
  function remove(id) {
    setComments((prev) => prev.filter((c) => c.id !== id));
  }

  const flaggedCount = comments.filter((c) => c.status === "flagged").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {["all", "approved", "flagged"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all border ${
              filter === f
                ? "bg-teal-500/20 border-teal-500/35 text-teal-300"
                : "bg-[var(--bg-card)] border-[var(--bd-normal)] text-[var(--text-3)] hover:bg-[var(--bg-card-hover)]"
            }`}
          >
            {f === "all"
              ? `All (${comments.length})`
              : f === "flagged"
                ? `🚩 Flagged (${flaggedCount})`
                : `Approved (${comments.filter((c) => c.status === "approved").length})`}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((c) => (
          <div
            key={c.id}
            className={`rounded-2xl border p-4 transition-colors ${
              c.status === "flagged"
                ? "border-red-500/25 bg-red-500/5"
                : "border-[var(--bd-normal)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)]"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-8 h-8 rounded-full bg-gradient-to-br ${c.gradient} flex-shrink-0 flex items-center justify-center text-[11px] font-bold text-white mt-0.5`}
              >
                {c.initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-[var(--text-1)]">
                    {c.author}
                  </span>
                  <span className="text-[11px] text-[var(--text-5)]">·</span>
                  <span className="text-[11px] text-[var(--text-5)]">
                    {c.time}
                  </span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="text-xs text-[var(--text-4)] mb-1.5 truncate">
                  on <span className="text-[var(--text-3)]">{c.post}</span>
                </p>
                <p className="text-sm text-[var(--text-2)] leading-relaxed">
                  {c.text}
                </p>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                {c.status === "flagged" && (
                  <button
                    onClick={() => approve(c.id)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 hover:bg-emerald-500/25 transition-colors"
                  >
                    <IcCheck /> Approve
                  </button>
                )}
                <button
                  onClick={() => remove(c.id)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors"
                >
                  <IcTrash /> Delete
                </button>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[var(--bd-normal)] py-14 text-center">
            <p className="text-sm text-[var(--text-4)]">
              No comments in this category.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Slug helper
// ─────────────────────────────────────────────────────────────────────────────
function toSlug(str) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

// ─────────────────────────────────────────────────────────────────────────────
// TaxonomyTab
// ─────────────────────────────────────────────────────────────────────────────
function TaxonomyTab() {
  const [section, setSection] = useState("categories"); // "categories" | "tags"
  const [categories, setCategories] = useState(MOCK_CATEGORIES);
  const [tags, setTags] = useState(MOCK_TAGS);

  // Inline editing
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    name: "",
    slug: "",
    description: "",
  });

  // New item form
  const [showForm, setShowForm] = useState(false);
  const [newDraft, setNewDraft] = useState({
    name: "",
    slug: "",
    description: "",
  });
  const [nextId, setNextId] = useState(200);

  // FK delete warning
  const [deleteWarn, setDeleteWarn] = useState(null); // { id, name, postCount }

  // Local activity log
  const [logs, setLogs] = useState([]);

  const items = section === "categories" ? categories : tags;
  const setItems = section === "categories" ? setCategories : setTags;
  const typeLabel = section === "categories" ? "category" : "tag";
  const accentColor = section === "categories" ? "#2dd4bf" : "#a78bfa";

  function addLog(action, name) {
    setLogs((prev) => [
      { id: Date.now(), action, name, type: section, time: "Just now" },
      ...prev.slice(0, 19),
    ]);
  }

  // ── CREATE ────────────────────────────────────────────────────────────────
  function handleCreate() {
    if (!newDraft.name.trim()) return;
    const item = {
      id: nextId,
      name: newDraft.name.trim(),
      slug: newDraft.slug.trim() || toSlug(newDraft.name),
      description: newDraft.description.trim(),
      postCount: 0,
      color: accentColor,
    };
    setItems((prev) => [...prev, item]);
    setNextId((n) => n + 1);
    setNewDraft({ name: "", slug: "", description: "" });
    setShowForm(false);
    addLog(`Created ${typeLabel}`, item.name);
  }

  // ── UPDATE ────────────────────────────────────────────────────────────────
  function startEdit(item) {
    setEditingId(item.id);
    setEditDraft({
      name: item.name,
      slug: item.slug,
      description: item.description,
    });
    setShowForm(false);
  }
  function confirmEdit(id) {
    if (!editDraft.name.trim()) return;
    const updated = {
      name: editDraft.name.trim(),
      slug: editDraft.slug.trim() || toSlug(editDraft.name),
      description: editDraft.description.trim(),
    };
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, ...updated } : i)),
    );
    addLog(`Updated ${typeLabel}`, updated.name);
    setEditingId(null);
  }
  function cancelEdit() {
    setEditingId(null);
  }

  // ── DELETE ────────────────────────────────────────────────────────────────
  function requestDelete(item) {
    if (item.postCount > 0) {
      setDeleteWarn({
        id: item.id,
        name: item.name,
        postCount: item.postCount,
      });
    } else {
      commitDelete(item.id, item.name);
    }
  }
  function commitDelete(id, name) {
    setItems((prev) => prev.filter((i) => i.id !== id));
    addLog(`Deleted ${typeLabel}`, name);
    setDeleteWarn(null);
  }

  // ── Field helpers ────────────────────────────────────────────────────────
  function DraftInput({ draft, setDraft, autoSlug = true }) {
    return (
      <div className="flex flex-1 items-center gap-2 min-w-0">
        <input
          value={draft.name}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              name: e.target.value,
              slug: autoSlug ? toSlug(e.target.value) : d.slug,
            }))
          }
          placeholder="Name *"
          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-page)] border border-[var(--bd-input)] text-[var(--text-1)] placeholder-[var(--text-5)] outline-none focus:border-teal-500 transition-colors"
        />
        <input
          value={draft.slug}
          onChange={(e) => setDraft((d) => ({ ...d, slug: e.target.value }))}
          placeholder="slug"
          className="w-[120px] flex-shrink-0 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-page)] border border-[var(--bd-input)] text-[var(--text-1)] placeholder-[var(--text-5)] outline-none focus:border-teal-500 transition-colors font-mono"
        />
        <input
          value={draft.description}
          onChange={(e) =>
            setDraft((d) => ({ ...d, description: e.target.value }))
          }
          placeholder="Description (optional)"
          className="flex-[2] min-w-0 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-page)] border border-[var(--bd-input)] text-[var(--text-1)] placeholder-[var(--text-5)] outline-none focus:border-teal-500 transition-colors"
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Section toggle */}
      <div className="flex items-center gap-2">
        {["categories", "tags"].map((s) => (
          <button
            key={s}
            onClick={() => {
              setSection(s);
              setEditingId(null);
              setShowForm(false);
              setDeleteWarn(null);
            }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all border capitalize ${
              section === s
                ? s === "categories"
                  ? "bg-teal-500/20 border-teal-500/35 text-teal-300"
                  : "bg-violet-500/20 border-violet-500/35 text-violet-300"
                : "bg-[var(--bg-card)] border-[var(--bd-normal)] text-[var(--text-3)] hover:bg-[var(--bg-card-hover)]"
            }`}
          >
            {s === "categories"
              ? `📁 Categories (${categories.length})`
              : `🏷️ Tags (${tags.length})`}
          </button>
        ))}
        <div className="flex-1" />
        <button
          onClick={() => {
            setShowForm((v) => !v);
            setEditingId(null);
            setNewDraft({ name: "", slug: "", description: "" });
          }}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border transition-all ${
            showForm
              ? "bg-[var(--bg-card-hover)] border-[var(--bd-normal)] text-[var(--text-3)]"
              : "bg-teal-500/20 border-teal-500/35 text-teal-300 hover:bg-teal-500/30"
          }`}
        >
          {showForm ? <IcX /> : <IcPlus />}
          {showForm ? "Cancel" : `Add ${typeLabel}`}
        </button>
      </div>

      {/* FK delete warning banner */}
      {deleteWarn && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/8 p-4">
          <svg
            className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
            />
          </svg>
          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-300">
              Cannot delete &ldquo;{deleteWarn.name}&rdquo;
            </p>
            <p className="text-xs text-amber-400/80 mt-0.5">
              This {typeLabel} is referenced by{" "}
              <strong>
                {deleteWarn.postCount} post{deleteWarn.postCount > 1 ? "s" : ""}
              </strong>
              . Reassign or remove those posts first before deleting.
            </p>
          </div>
          <button
            onClick={() => setDeleteWarn(null)}
            className="text-amber-500 hover:text-amber-300 transition-colors mt-0.5"
          >
            <IcX />
          </button>
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--bd-subtle)] text-left">
                <th className="px-5 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Name
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Slug
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Description
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider text-center">
                  Posts
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--bd-subtle)]">
              {/* Add new row */}
              {showForm && (
                <tr className="bg-teal-500/5 border-b border-teal-500/20">
                  <td colSpan={4} className="px-5 py-3">
                    <DraftInput
                      draft={newDraft}
                      setDraft={setNewDraft}
                      autoSlug
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={handleCreate}
                        disabled={!newDraft.name.trim()}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] bg-teal-500/20 border border-teal-500/30 text-teal-300 hover:bg-teal-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-semibold"
                      >
                        <IcCheck /> Save
                      </button>
                      <button
                        onClick={() => setShowForm(false)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] bg-[var(--bg-card-hover)] border border-[var(--bd-normal)] text-[var(--text-4)] hover:text-[var(--text-2)] transition-colors"
                      >
                        <IcX />
                      </button>
                    </div>
                  </td>
                </tr>
              )}

              {items.map((item) =>
                editingId === item.id ? (
                  // Edit row
                  <tr
                    key={item.id}
                    className="bg-violet-500/5 border-b border-violet-500/20"
                  >
                    <td colSpan={4} className="px-5 py-3">
                      <DraftInput
                        draft={editDraft}
                        setDraft={setEditDraft}
                        autoSlug={false}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => confirmEdit(item.id)}
                          disabled={!editDraft.name.trim()}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] bg-violet-500/20 border border-violet-500/30 text-violet-300 hover:bg-violet-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-semibold"
                        >
                          <IcCheck /> Update
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] bg-[var(--bg-card-hover)] border border-[var(--bd-normal)] text-[var(--text-4)] hover:text-[var(--text-2)] transition-colors"
                        >
                          <IcX />
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  // Normal row
                  <tr
                    key={item.id}
                    className="hover:bg-[var(--bg-card-hover)] transition-colors group"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ background: item.color }}
                        />
                        <span className="font-semibold text-[var(--text-1)] text-[13px]">
                          {item.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <code className="text-[11px] text-[var(--text-4)] bg-[var(--bg-page)] px-2 py-0.5 rounded-md border border-[var(--bd-subtle)]">
                        {item.slug}
                      </code>
                    </td>
                    <td className="px-4 py-3.5 text-[13px] text-[var(--text-4)] max-w-[260px] truncate">
                      {item.description || (
                        <span className="text-[var(--text-5)] italic">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          item.postCount > 0
                            ? "bg-teal-500/15 text-teal-400 border-teal-500/25"
                            : "bg-[var(--bg-page)] text-[var(--text-5)] border-[var(--bd-subtle)]"
                        }`}
                      >
                        {item.postCount}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => startEdit(item)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] bg-[var(--bg-card-hover)] border border-[var(--bd-normal)] text-[var(--text-3)] hover:text-[var(--text-1)] transition-colors"
                        >
                          <IcEdit /> Edit
                        </button>
                        <button
                          onClick={() => requestDelete(item)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors"
                        >
                          <IcTrash /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ),
              )}

              {items.length === 0 && !showForm && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-14 text-center text-sm text-[var(--text-5)]"
                  >
                    No {section} yet. Add one above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Activity log */}
      {logs.length > 0 && (
        <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--bd-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-1)]">
              Activity Log
            </h2>
            <button
              onClick={() => setLogs([])}
              className="text-[11px] text-[var(--text-5)] hover:text-[var(--text-3)] transition-colors"
            >
              Clear
            </button>
          </div>
          <div className="divide-y divide-[var(--bd-subtle)]">
            {logs.map((log) => (
              <div key={log.id} className="flex items-center gap-3 px-5 py-3">
                <span
                  className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                    log.action.startsWith("Created")
                      ? "bg-teal-400"
                      : log.action.startsWith("Updated")
                        ? "bg-violet-400"
                        : "bg-red-400"
                  }`}
                />
                <p className="flex-1 text-[13px] text-[var(--text-2)]">
                  <span className="font-semibold">{log.action}</span>: &ldquo;
                  {log.name}&rdquo;
                  <span className="ml-2 text-[11px] text-[var(--text-5)] capitalize">
                    [{log.type}]
                  </span>
                </p>
                <span className="text-[11px] text-[var(--text-5)] flex-shrink-0">
                  {log.time}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// AI Moderation — mock data
// ─────────────────────────────────────────────────────────────────────────────
const MOCK_AI_QUEUE = [
  {
    id: 1,
    type: "comment",
    author: "Unknown",
    initials: "?",
    gradient: "from-red-500 to-rose-700",
    status: "pending",
    post: "React Server Components: A Deep Dive",
    content: "Buy cheap followers DISCOUNT link below!!! 99% OFF click now",
    time: "5m ago",
    labels: [
      { name: "Spam", score: 0.97, color: "rose" },
      { name: "Off-topic", score: 0.81, color: "orange" },
    ],
  },
  {
    id: 2,
    type: "comment",
    author: "Unknown",
    initials: "?",
    gradient: "from-red-500 to-rose-700",
    status: "pending",
    post: "The Future of AI in Software Development",
    content:
      "This article is completely wrong and you have no idea what you're talking about. Garbage content!!!",
    time: "12m ago",
    labels: [
      { name: "Toxicity", score: 0.91, color: "red" },
      { name: "Harassment", score: 0.76, color: "pink" },
    ],
  },
  {
    id: 3,
    type: "post",
    author: "Phúc Nguyên",
    initials: "PN",
    gradient: "from-amber-500 to-orange-600",
    status: "pending",
    post: "10 Tips for Better Sleep",
    content:
      "Detailed guide with undisclosed affiliate links to supplements — sponsored content without disclosure.",
    time: "34m ago",
    labels: [
      { name: "Undisclosed Ad", score: 0.88, color: "amber" },
      { name: "Spam", score: 0.62, color: "rose" },
    ],
  },
  {
    id: 4,
    type: "comment",
    author: "Anonymous",
    initials: "AN",
    gradient: "from-gray-500 to-slate-600",
    status: "pending",
    post: "Building Scalable APIs with Node.js and GraphQL",
    content:
      "I hate people who write these kinds of tutorials. They're all idiots.",
    time: "52m ago",
    labels: [
      { name: "Hate Speech", score: 0.84, color: "red" },
      { name: "Toxicity", score: 0.79, color: "rose" },
    ],
  },
  {
    id: 5,
    type: "comment",
    author: "Unknown",
    initials: "?",
    gradient: "from-red-500 to-rose-700",
    status: "pending",
    post: "Mastering Tailwind CSS: Tips and Tricks for 2026",
    content:
      "Visit my site for FREE Tailwind templates: [link removed by filter]",
    time: "1h ago",
    labels: [{ name: "Spam", score: 0.93, color: "rose" }],
  },
  {
    id: 6,
    type: "post",
    author: "Quốc Bảo",
    initials: "QB",
    gradient: "from-lime-500 to-green-500",
    status: "reviewing",
    post: "Why Vaccines Cause Autism: A Review",
    content:
      "Article cites debunked studies and makes unsubstantiated health claims about vaccine safety.",
    time: "2h ago",
    labels: [
      { name: "Misinformation", score: 0.95, color: "violet" },
      { name: "Health Risk", score: 0.89, color: "red" },
    ],
  },
];

const AI_ACTIVITY_LOG = [
  {
    id: 1,
    action: "auto_removed",
    content: "Spam comment on 'Understanding Kubernetes'",
    confidence: 0.98,
    time: "3m ago",
  },
  {
    id: 2,
    action: "auto_approved",
    content: "Comment by Thu Hà on 'React Server Components'",
    confidence: 0.99,
    time: "8m ago",
  },
  {
    id: 3,
    action: "auto_removed",
    content: "Spam post from banned user account",
    confidence: 0.97,
    time: "15m ago",
  },
  {
    id: 4,
    action: "auto_approved",
    content: "Comment by Lan Anh on GraphQL API guide",
    confidence: 0.98,
    time: "22m ago",
  },
  {
    id: 5,
    action: "escalated",
    content: "Borderline post flagged for human review",
    confidence: 0.61,
    time: "31m ago",
  },
  {
    id: 6,
    action: "auto_removed",
    content: "Hate speech comment on editorial post",
    confidence: 0.95,
    time: "44m ago",
  },
  {
    id: 7,
    action: "auto_approved",
    content: "14 routine comments batch-approved",
    confidence: 0.99,
    time: "1h ago",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// AI Moderation Tab
// ─────────────────────────────────────────────────────────────────────────────
function AIModerationTab() {
  const [filter, setFilter] = useState("all");
  const [resolvedIds, setResolvedIds] = useState(new Set());
  const [thresholds, setThresholds] = useState({
    spam: 80,
    toxicity: 75,
    hate_speech: 70,
    misinformation: 85,
  });
  const [autoRemove, setAutoRemove] = useState({
    spam: true,
    toxicity: false,
    hate_speech: true,
    misinformation: false,
  });

  function handleAction(id) {
    setResolvedIds((prev) => new Set([...prev, id]));
  }

  const activeItems = MOCK_AI_QUEUE.filter(
    (item) =>
      !resolvedIds.has(item.id) && (filter === "all" || item.type === filter),
  );
  const pendingCount = MOCK_AI_QUEUE.filter(
    (i) => !resolvedIds.has(i.id),
  ).length;

  function labelCls(color) {
    return (
      {
        rose: "bg-rose-500/15 text-rose-300 border-rose-500/30",
        red: "bg-red-500/15 text-red-300 border-red-500/30",
        orange: "bg-orange-500/15 text-orange-300 border-orange-500/30",
        amber: "bg-amber-500/15 text-amber-300 border-amber-500/30",
        pink: "bg-pink-500/15 text-pink-300 border-pink-500/30",
        violet: "bg-violet-500/15 text-violet-300 border-violet-500/30",
      }[color] ?? "bg-gray-500/15 text-gray-300 border-gray-500/30"
    );
  }

  const THRESHOLD_CONFIG = [
    { key: "spam", label: "Spam", color: "#f43f5e" },
    { key: "toxicity", label: "Toxicity", color: "#ef4444" },
    { key: "hate_speech", label: "Hate Speech", color: "#ec4899" },
    { key: "misinformation", label: "Misinformation", color: "#a78bfa" },
  ];

  return (
    <div className="space-y-6">
      {/* ── Stats bar ── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          {
            label: "Reviewed Today",
            value: "248",
            sub: "↑ 12% vs yesterday",
            color: "text-[var(--text-1)]",
          },
          {
            label: "Auto-approved",
            value: "201",
            sub: "81.0% of total",
            color: "text-emerald-400",
          },
          {
            label: "Auto-removed",
            value: "31",
            sub: "12.5% of total",
            color: "text-red-400",
          },
          {
            label: "Awaiting Review",
            value: String(pendingCount),
            sub: "Needs human action",
            color: "text-amber-400",
          },
          {
            label: "Model Accuracy",
            value: "96.2%",
            sub: "30-day average",
            color: "text-violet-400",
          },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] px-4 py-4"
          >
            <p className={`text-xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-[11px] font-semibold text-[var(--text-3)] mt-0.5 leading-tight">
              {s.label}
            </p>
            <p className="text-[10px] text-[var(--text-5)] mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1fr_296px] gap-6 items-start">
        {/* ── LEFT: Review Queue ── */}
        <div className="space-y-4">
          {/* Filter tabs */}
          <div className="flex items-center gap-2">
            {["all", "comment", "post"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors border ${
                  filter === f
                    ? "bg-violet-500/20 text-violet-300 border-violet-500/30"
                    : "bg-[var(--bg-card)] text-[var(--text-4)] border-[var(--bd-normal)] hover:border-violet-500/30"
                }`}
              >
                {f === "all" ? "All" : f === "comment" ? "Comments" : "Posts"}
              </button>
            ))}
            <span className="ml-auto text-[12px] text-[var(--text-5)]">
              {activeItems.length} item{activeItems.length !== 1 ? "s" : ""}{" "}
              pending
            </span>
          </div>

          {/* Queue items */}
          {activeItems.length === 0 ? (
            <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-14 flex flex-col items-center gap-3 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-emerald-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <p className="text-sm font-bold text-[var(--text-1)]">
                Queue clear!
              </p>
              <p className="text-xs text-[var(--text-5)]">
                All flagged items have been reviewed.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeItems.map((item) => {
                const topScore = Math.max(...item.labels.map((l) => l.score));
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden"
                  >
                    <div className="px-5 py-4">
                      {/* Author row */}
                      <div className="flex items-start gap-3 mb-3">
                        <div
                          className={`w-9 h-9 rounded-full flex-shrink-0 bg-gradient-to-br ${item.gradient} flex items-center justify-center text-[11px] font-bold text-white`}
                        >
                          {item.initials}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-[var(--text-1)]">
                              {item.author}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                                item.type === "comment"
                                  ? "bg-sky-500/15 text-sky-300 border-sky-500/25"
                                  : "bg-teal-500/15 text-teal-300 border-teal-500/25"
                              }`}
                            >
                              {item.type === "comment" ? "comment" : "post"}
                            </span>
                            <span className="text-[11px] text-[var(--text-5)] ml-auto">
                              {item.time}
                            </span>
                          </div>
                          <p className="text-[11px] text-[var(--text-5)] truncate mt-0.5">
                            on:{" "}
                            <span className="text-[var(--text-4)]">
                              {item.post}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Content excerpt */}
                      <p className="text-sm text-[var(--text-3)] bg-[var(--bg-page)] border border-[var(--bd-subtle)] rounded-xl px-3 py-2.5 leading-relaxed mb-3 line-clamp-2">
                        &ldquo;{item.content}&rdquo;
                      </p>

                      {/* AI labels */}
                      <div className="flex items-center gap-2 flex-wrap mb-3">
                        <span className="text-[10px] text-[var(--text-5)] font-semibold uppercase tracking-wider">
                          AI:
                        </span>
                        {item.labels.map((lbl) => (
                          <span
                            key={lbl.name}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${labelCls(lbl.color)}`}
                          >
                            {lbl.name}
                            <span className="opacity-70">
                              {Math.round(lbl.score * 100)}%
                            </span>
                          </span>
                        ))}
                      </div>

                      {/* Confidence bar */}
                      <div className="mb-4">
                        <div className="flex justify-between text-[10px] text-[var(--text-5)] mb-1">
                          <span>Confidence</span>
                          <span>{Math.round(topScore * 100)}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[var(--bg-card-hover)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-500"
                            style={{ width: `${Math.round(topScore * 100)}%` }}
                          />
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          onClick={() => handleAction(item.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 hover:bg-emerald-500/25 transition-colors"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2.5}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                          Approve
                        </button>
                        <button
                          onClick={() => handleAction(item.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-500/15 text-red-300 border border-red-500/25 hover:bg-red-500/25 transition-colors"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2.5}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                          Remove
                        </button>
                        <button
                          onClick={() => handleAction(item.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/25 hover:bg-amber-500/25 transition-colors"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2.5}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                            />
                          </svg>
                          Escalate
                        </button>
                        <span className="ml-auto">
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${
                              item.status === "reviewing"
                                ? "bg-sky-500/15 text-sky-300 border-sky-500/25"
                                : "bg-amber-500/15 text-amber-300 border-amber-500/25"
                            }`}
                          >
                            {item.status}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── RIGHT: Settings + Activity ── */}
        <div className="space-y-5">
          {/* Detection thresholds */}
          <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[var(--bd-subtle)] flex items-center gap-2">
              <svg
                className="w-4 h-4 text-violet-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                />
              </svg>
              <h3 className="text-xs font-bold text-[var(--text-2)]">
                Detection Thresholds
              </h3>
            </div>
            <div className="px-4 py-4 space-y-5">
              {THRESHOLD_CONFIG.map(({ key, label, color }) => (
                <div key={key}>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-[11px] font-semibold text-[var(--text-3)]">
                      {label}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[11px] font-black tabular-nums"
                        style={{ color }}
                      >
                        {thresholds[key]}%
                      </span>
                      {/* Auto-remove toggle */}
                      <div
                        onClick={() =>
                          setAutoRemove((p) => ({ ...p, [key]: !p[key] }))
                        }
                        className="relative w-7 h-3.5 rounded-full cursor-pointer transition-colors border"
                        style={
                          autoRemove[key]
                            ? {
                                backgroundColor: color + "99",
                                borderColor: color + "80",
                              }
                            : undefined
                        }
                        title={`Auto-remove: ${autoRemove[key] ? "on" : "off"}`}
                      >
                        <span
                          className={`absolute top-[1px] left-[1px] w-[10px] h-[10px] rounded-full bg-white shadow transition-transform ${
                            autoRemove[key] ? "translate-x-[14px]" : ""
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={99}
                    value={thresholds[key]}
                    onChange={(e) =>
                      setThresholds((p) => ({
                        ...p,
                        [key]: Number(e.target.value),
                      }))
                    }
                    className="w-full h-1 rounded-full cursor-pointer appearance-none bg-[var(--bg-card-hover)]"
                    style={{ accentColor: color }}
                  />
                  <p className="text-[9px] text-[var(--text-5)] mt-1">
                    Auto-remove:{" "}
                    <span
                      className={
                        autoRemove[key]
                          ? "text-emerald-400"
                          : "text-[var(--text-5)]"
                      }
                    >
                      {autoRemove[key] ? "On" : "Off"}
                    </span>
                  </p>
                </div>
              ))}
            </div>
            <div className="px-4 py-3 border-t border-[var(--bd-subtle)] bg-[var(--bg-page)]">
              <p className="text-[10px] text-[var(--text-5)] leading-relaxed">
                Items above threshold are flagged. Toggle to auto-remove without
                human review.
              </p>
            </div>
          </div>

          {/* Recent AI actions */}
          <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[var(--bd-subtle)] flex items-center gap-2">
              <svg
                className="w-4 h-4 text-teal-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
              <h3 className="text-xs font-bold text-[var(--text-2)]">
                Recent AI Actions
              </h3>
            </div>
            <div className="divide-y divide-[var(--bd-subtle)]">
              {AI_ACTIVITY_LOG.map((log) => (
                <div
                  key={log.id}
                  className="px-4 py-3 hover:bg-[var(--bg-card-hover)] transition-colors"
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${
                        log.action === "auto_approved"
                          ? "bg-emerald-400"
                          : log.action === "auto_removed"
                            ? "bg-red-400"
                            : "bg-amber-400"
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] text-[var(--text-3)] leading-snug">
                        {log.content}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span
                          className={`text-[9px] font-bold uppercase tracking-wide ${
                            log.action === "auto_approved"
                              ? "text-emerald-400"
                              : log.action === "auto_removed"
                                ? "text-red-400"
                                : "text-amber-400"
                          }`}
                        >
                          {log.action.replace(/_/g, " ")}
                        </span>
                        <span className="text-[9px] text-[var(--text-5)]">
                          · {Math.round(log.confidence * 100)}% conf
                        </span>
                        <span className="text-[9px] text-[var(--text-5)] ml-auto">
                          {log.time}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Admin sidebar nav
// ─────────────────────────────────────────────────────────────────────────────
function getNavItems(t) {
  return [
    { id: "overview", label: t("adminShell.nav.overview"), icon: <IcDashboard /> },
    { id: "users", label: t("adminShell.nav.users"), icon: <IcUsers /> },
    { id: "posts", label: t("adminShell.nav.posts"), icon: <IcDoc /> },
    { id: "comments", label: t("adminShell.nav.comments"), icon: <IcComment /> },
    { id: "taxonomy", label: t("adminShell.nav.taxonomy"), icon: <IcTag /> },
    { id: "ai_moderation", label: t("adminShell.nav.aiModeration"), icon: <IcRobot /> },
    { id: "roles", label: t("adminShell.nav.roles"), icon: <IcKey /> },
    { id: "permissions", label: t("adminShell.nav.permissions"), icon: <IcKey /> },
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Admin page
// ─────────────────────────────────────────────────────────────────────────────
function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const { theme, toggleTheme } = useTheme();
  const { currentUser, roles } = useRBAC();
  const { user: authUser, accessToken } = useAuth();
  const { lang, toggleLang, t } = useLang();
  const [badges, setBadges] = useState({
    commentsPending: null,
    moderationPending: null,
    notifications: null,
  });

  const navItems = getNavItems(t);
  const tab = navItems.find((n) => n.id === activeTab);
  const authRoles = Array.isArray(authUser?.roles) ? authUser.roles : [];
  const hasAdminRole = authRoles.some((r) => {
    const normalized = String(r).toUpperCase().trim();
    return [
      "ROLE_ADMIN",
      "ROLE_SUPER_ADMIN",
      "ADMIN",
      "SUPER_ADMIN",
      "SUPERADMIN",
    ].includes(normalized);
  });
  const fallbackInitials = (authUser?.username || "A")
    .slice(0, 2)
    .toUpperCase();
  const displayInitials = fallbackInitials;
  const displayName = authUser?.username || t("adminShell.accountFallback");
  const displayRoleLabel = authRoles.length
    ? authRoles
        .map((r) =>
          String(r)
            .replace(/^ROLE_/i, "")
            .toLowerCase()
            .replace(/_/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase()),
        )
        .join(", ")
    : t("adminShell.roleFallback");

  useEffect(() => {
    let mounted = true;
    async function loadBadges() {
      if (!accessToken) {
        if (mounted) {
          setBadges({
            commentsPending: null,
            moderationPending: null,
            notifications: null,
          });
        }
        return;
      }

      const [commentsRes, moderationRes, notificationsRes] = await Promise.allSettled([
        getAdminComments(accessToken, { page: 0, size: 1, status: "pending" }),
        getManagementPostsByStatus(accessToken, {
          status: "pending",
          pageNumber: 1,
          pageSize: 1,
        }),
        getUnreadNotificationCount(accessToken),
      ]);

      if (!mounted) return;
      const commentsPending =
        commentsRes.status === "fulfilled" &&
        Number.isFinite(Number(commentsRes.value?.totalElements))
          ? Number(commentsRes.value.totalElements)
          : null;
      const moderationPending =
        moderationRes.status === "fulfilled" &&
        Number.isFinite(Number(moderationRes.value?.totalElements))
          ? Number(moderationRes.value.totalElements)
          : null;
      const notifications =
        notificationsRes.status === "fulfilled" &&
        Number.isFinite(Number(notificationsRes.value?.unreadCount))
          ? Number(notificationsRes.value.unreadCount)
          : null;

      setBadges({
        commentsPending,
        moderationPending,
        notifications,
      });
    }

    loadBadges();
    return () => {
      mounted = false;
    };
  }, [accessToken]);

  if (authUser && !hasAdminRole) {
    return (
      <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center p-6">
        <div className="text-center space-y-5 max-w-sm">
          <div className="w-20 h-20 rounded-3xl bg-red-500/10 border border-red-500/25 flex items-center justify-center mx-auto">
            <svg
              className="w-10 h-10 text-red-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-black text-[var(--text-1)]">
              {t("adminShell.accessDenied.title")}
            </h1>
            <p className="text-sm text-[var(--text-4)] mt-2 leading-relaxed">
              {t("adminShell.accessDenied.message")}
            </p>
            <p className="text-xs text-[var(--text-5)] mt-2">
              {t("adminShell.accessDenied.loggedInAs")}:{" "}
              <span className="font-semibold">{displayName}</span> (
              {displayRoleLabel})
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--bd-normal)] text-sm text-[var(--text-2)] hover:bg-[var(--bg-card-hover)] transition-colors"
          >
            {t("adminShell.backToSite")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)] transition-colors duration-300 flex">
      {/* ── Admin Sidebar ── */}
      <aside className="fixed top-0 left-0 h-screen w-[220px] flex flex-col z-40 bg-[var(--bg-sidebar)] border-r border-[var(--bd-normal)] backdrop-blur-xl">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-4 border-b border-[var(--bd-normal)]">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-teal-500 flex items-center justify-center flex-shrink-0">
            <IcShield />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-black text-[var(--text-1)] leading-tight">
              ThinkFlow
            </p>
            <p className="text-[10px] text-[var(--text-5)] leading-tight tracking-wide uppercase">
              {t("adminShell.panel")}
            </p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                activeTab === item.id
                  ? "bg-violet-500/20 text-violet-300 border border-violet-500/25"
                  : "text-[var(--text-3)] hover:bg-[var(--bg-card)] hover:text-[var(--text-1)] border border-transparent"
              }`}
            >
              <span
                className={
                  activeTab === item.id
                    ? "text-violet-400"
                    : "text-[var(--text-5)]"
                }
              >
                {item.icon}
              </span>
              <span className="flex-1 text-left">{item.label}</span>
              {(item.id === "comments" && Number(badges.commentsPending) > 0) ||
              (item.id === "ai_moderation" && Number(badges.moderationPending) > 0) ? (
                <span className="w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {item.id === "comments" ? badges.commentsPending : badges.moderationPending}
                </span>
              ) : null}
            </button>
          ))}
        </nav>

        {/* Bottom */}
        <div className="px-3 py-3 border-t border-[var(--bd-normal)] space-y-2">
          <Link
            to="/"
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-[var(--text-3)] hover:bg-[var(--bg-card)] hover:text-[var(--text-1)] border border-transparent transition-all duration-150"
          >
            <span className="text-[var(--text-5)]">
              <IcHome />
            </span>
            {t("adminShell.backToSite")}
          </Link>

          <div className="flex items-center justify-between px-2 pt-1">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-6 h-6 rounded-full bg-gradient-to-br from-violet-600 to-indigo-700 flex-shrink-0 flex items-center justify-center text-[9px] font-bold text-white"
              >
                {displayInitials}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[var(--text-2)] leading-tight truncate">
                  {displayName}
                </p>
                <p className="text-[9px] font-bold leading-tight text-violet-300">
                  {displayRoleLabel}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={toggleLang}
                className="px-1.5 h-6 rounded-md border border-[var(--bd-normal)] bg-[var(--bg-card)] text-[10px] font-semibold text-[var(--text-2)] hover:bg-[var(--bg-card-hover)] transition-all"
                title={t("adminShell.switchLanguage")}
              >
                {lang === "vi" ? "VI" : "EN"}
              </button>
              <button
                onClick={toggleTheme}
                className="flex items-center justify-center w-6 h-6 rounded-md border border-[var(--bd-normal)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition-all text-[var(--text-3)] flex-shrink-0"
                title={t("adminShell.toggleTheme")}
              >
                {theme === "dark" ? <IcSun /> : <IcMoon />}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main content ── */}
      <div
        className="flex-1 flex flex-col min-h-screen"
        style={{ marginLeft: "var(--sidebar-width, 220px)" }}
      >
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between px-7 py-4 border-b border-[var(--bd-subtle)] bg-[var(--bg-topbar)] backdrop-blur-md">
          <div>
            <h1 className="text-base font-bold text-[var(--text-1)]">
              {tab?.label}
            </h1>
            <p className="text-[11px] text-[var(--text-5)] leading-tight">
              ThinkFlow Admin · April 4, 2026
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Notifications */}
            <div className="relative">
              <button className="w-8 h-8 rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--text-3)] hover:bg-[var(--bg-card-hover)] transition-all">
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
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
              </button>
              {Number(badges.notifications) > 0 ? (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {badges.notifications}
                </span>
              ) : null}
            </div>
            {/* Settings */}
            <button className="w-8 h-8 rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--text-3)] hover:bg-[var(--bg-card-hover)] transition-all">
              <IcSettings />
            </button>
            {/* Admin avatar */}
            <div
              className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center text-[11px] font-bold text-white"
            >
              {displayInitials}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 px-7 py-7">
          {activeTab === "overview" && <OverviewPage />}
          {activeTab === "users" && <AdminUsersApiPage />}
          {activeTab === "posts" && <AdminPostsApiPage />}
          {activeTab === "comments" && <AdminCommentsApiPage />}
          {activeTab === "taxonomy" && <AdminTaxonomyApiPage />}
          {activeTab === "ai_moderation" && <AdminAiModerationApiPage />}
          {activeTab === "roles" && <RolesApiPage />}
          {activeTab === "permissions" && <PermissionsApiPage />}
        </main>
      </div>
    </div>
  );
}

export default function Admin() {
  return (
    <RBACProvider>
      <AdminDashboard />
    </RBACProvider>
  );
}
