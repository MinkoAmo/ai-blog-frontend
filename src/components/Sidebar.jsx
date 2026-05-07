import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import { useLang } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { canAccessAdmin } from "../utils/rbac";
import { useState, useRef, useEffect, useCallback } from "react";
import { searchPosts } from "../services/postService";
import {
  getMyNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  subscribeNotifications,
} from "../services/notificationService";

const SIDEBAR_EXPANDED_WIDTH = 220;
const SIDEBAR_COLLAPSED_WIDTH = 76;
const SIDEBAR_STORAGE_KEY = "thinkflow.sidebar.collapsed";
const APP_TIME_ZONE = "Asia/Bangkok";

// ── Icons ────────────────────────────────────────────────────────────────────
export const IcHome = () => (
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
export const IcDoc = () => (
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
export const IcBookmark = () => (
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
      d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
    />
  </svg>
);
export const IcForum = () => (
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
      d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z"
    />
  </svg>
);
export const IcSearch = () => (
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
      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
    />
  </svg>
);
export const IcPen = () => (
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
      d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
    />
  </svg>
);
export const IcDraft = () => (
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
      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
    />
  </svg>
);
export const IcGlobe = () => (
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
      d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
);
export const IcUser = () => (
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
export const IcBell = () => (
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
      d="M15 17h5l-1.4-1.4a2 2 0 01-.6-1.4V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0a3 3 0 11-6 0m6 0H9"
    />
  </svg>
);

// ── Theme icons ──────────────────────────────────────────────────────────────
function SunIcon() {
  return (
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
}
function MoonIcon() {
  return (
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
}

// ── Logo ─────────────────────────────────────────────────────────────────────
export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 group">
      <svg viewBox="0 0 32 32" fill="none" className="w-8 h-8 flex-shrink-0">
        <defs>
          <linearGradient id="lgSb" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#2DD4BF" />
          </linearGradient>
        </defs>
        <circle
          cx="16"
          cy="13"
          r="7"
          stroke="url(#lgSb)"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M13 13a3 3 0 016 0c0 1.5-.8 2.7-2 3.5V19h-2v-2.5C13.8 15.7 13 14.5 13 13z"
          fill="url(#lgSb)"
        />
        <path
          d="M13 20h6M14 22h4"
          stroke="url(#lgSb)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M16 24.5c0 1-1 2-2.5 3M16 24.5c0 1 1 2 2.5 3"
          stroke="url(#lgSb)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="font-bold text-[15px] tracking-tight text-[var(--text-1)]">
        Think<span className="text-teal-400">Flow</span>
      </span>
    </Link>
  );
}

// ── Extra icons ───────────────────────────────────────────────────────────────
const IcShield = () => (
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
      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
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
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
    />
  </svg>
);
const IcSignOut = () => (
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
      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
    />
  </svg>
);
const IcChevronUpDown = () => (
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
      d="M8 9l4-4 4 4M16 15l-4 4-4-4"
    />
  </svg>
);
export default function Sidebar() {
  const { lang, toggleLang, t } = useLang();
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated, accessToken, user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const active = location.pathname;

  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchDebounceRef = useRef(null);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifMarkingAll, setNotifMarkingAll] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifPage, setNotifPage] = useState(0);
  const [notifHasNext, setNotifHasNext] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifApiAvailable, setNotifApiAvailable] = useState(true);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });
  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const asideRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const width = collapsed
      ? `${SIDEBAR_COLLAPSED_WIDTH}px`
      : `${SIDEBAR_EXPANDED_WIDTH}px`;
    document.documentElement.style.setProperty("--sidebar-width", width);
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    } catch {
      // ignore persistence failures
    }
    return () => {
      document.documentElement.style.setProperty(
        "--sidebar-width",
        `${SIDEBAR_EXPANDED_WIDTH}px`,
      );
    };
  }, [collapsed]);

  const isAdmin = (user?.roles ?? []).some((r) => {
    const name = (typeof r === "string" ? r : (r?.name ?? "")).toLowerCase();
    return canAccessAdmin(name);
  });

  useEffect(() => {
    if (!menuOpen && !notifOpen) return;
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen, notifOpen]);

  useEffect(() => {
    if (!searchOpen) {
      setSearchValue("");
      setSearchResults([]);
      return;
    }
    const timerId = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 0);
    return () => window.clearTimeout(timerId);
  }, [searchOpen]);

  const handleSearchChange = useCallback((value) => {
    setSearchValue(value);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    if (!value.trim()) {
      setSearchResults([]);
      return;
    }
    searchDebounceRef.current = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const data = await searchPosts(value.trim(), { pageSize: 8 });
        setSearchResults(data?.content ?? []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 400);
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (key === "escape") {
        setSearchOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      setUnreadCount(0);
      setNotifications([]);
      setNotifPage(0);
      setNotifHasNext(false);
      setNotifApiAvailable(true);
    }
  }, [isAuthenticated, accessToken]);

  const loadNotifications = async (pageToLoad = 0, append = false) => {
    if (!accessToken || !notifApiAvailable) return;
    setNotifLoading(true);
    try {
      const data = await getMyNotifications(accessToken, { page: pageToLoad, size: 8 });
      const items = data?.content ?? [];
      setNotifications((prev) => (append ? [...prev, ...items] : items));
      setNotifPage(data?.pageNumber ?? pageToLoad);
      setNotifHasNext(Boolean(data?.hasNext));
    } catch (error) {
      if (error?.status === 404) {
        setNotifApiAvailable(false);
      }
      if (!append) setNotifications([]);
      setNotifHasNext(false);
    } finally {
      setNotifLoading(false);
    }
  };

  useEffect(() => {
    if (!notifOpen || !accessToken) return;
    if (!notifApiAvailable) return;
    loadNotifications(0, false);
    getUnreadNotificationCount(accessToken)
      .then((data) => setUnreadCount(Math.max(data?.unreadCount ?? 0, 0)))
      .catch((error) => {
        if (error?.status === 404) {
          setNotifApiAvailable(false);
        }
      });
  }, [notifOpen, accessToken, notifApiAvailable]);

  useEffect(() => {
    if (!isAuthenticated || !accessToken || !notifApiAvailable) return undefined;
    const unsubscribe = subscribeNotifications(accessToken, {
      onConnected: (data) => {
        setUnreadCount(Math.max(data?.unreadCount ?? 0, 0));
      },
      onNotification: (data) => {
        const nextUnread = Math.max(data?.unreadCount ?? 0, 0);
        setUnreadCount(nextUnread);
        if (data?.item) {
          setNotifications((prev) => [data.item, ...prev.filter((n) => n.id !== data.item.id)]);
        }
      },
      onError: () => {},
    });

    // Fallback polling in case SSE disconnects silently.
    const intervalId = window.setInterval(() => {
      getUnreadNotificationCount(accessToken)
        .then((data) => setUnreadCount(Math.max(data?.unreadCount ?? 0, 0)))
        .catch((error) => {
          if (error?.status === 404) setNotifApiAvailable(false);
        });
    }, 60000);

    return () => {
      unsubscribe();
      window.clearInterval(intervalId);
    };
  }, [isAuthenticated, accessToken, notifApiAvailable]);

  const formatNotificationTime = (createdAt) => {
    if (!createdAt) return "";
    const date = new Date(createdAt);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString(lang === "vi" ? "vi-VN" : "en-US", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: APP_TIME_ZONE,
    });
  };

  const parsePayload = (payload) => {
    if (!payload) return null;
    if (typeof payload === "object") return payload;
    if (typeof payload !== "string") return null;
    try {
      const first = JSON.parse(payload);
      if (typeof first === "string") {
        try {
          return JSON.parse(first);
        } catch {
          return null;
        }
      }
      return first;
    } catch {
      return null;
    }
  };

  const navigateByNotification = (notification) => {
    const payload = parsePayload(notification?.payload);
    const targetUrl = payload?.targetUrl ?? payload?.url ?? payload?.path;
    const postId = payload?.postId ?? payload?.post_id ?? payload?.postID;
    const threadId = payload?.threadId ?? payload?.thread_id ?? payload?.threadID;
    const commentId =
      payload?.commentId ??
      payload?.comment_id ??
      payload?.commentID ??
      payload?.threadCommentId ??
      payload?.thread_comment_id;
    const parentCommentId =
      payload?.parentCommentId ??
      payload?.parent_comment_id ??
      payload?.parentCommentID;

    const query = new URLSearchParams();
    if (commentId) query.set("commentId", String(commentId));
    if (parentCommentId) query.set("parentCommentId", String(parentCommentId));
    const suffix = query.toString() ? `?${query.toString()}` : "";

    if (typeof targetUrl === "string" && targetUrl.startsWith("/")) {
      navigate(`${targetUrl}${suffix}`);
      return;
    }

    if (postId) {
      navigate(`/blog/${postId}${suffix}`);
      return;
    }
    if (threadId) {
      navigate(`/forums/${threadId}${suffix}`);
    }
  };

  const handleOpenNotifications = () => {
    setNotifOpen((prev) => !prev);
    setMenuOpen(false);
  };

  const handleMarkAllNotificationsAsRead = async () => {
    if (!accessToken || notifMarkingAll) return;
    setNotifMarkingAll(true);
    try {
      await markAllNotificationsAsRead(accessToken);
      setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
    } finally {
      setNotifMarkingAll(false);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!accessToken) return;
    if (!notification?.read) {
      try {
        await markNotificationAsRead(notification.id, accessToken);
        setNotifications((prev) =>
          prev.map((item) =>
            item.id === notification.id ? { ...item, read: true } : item,
          ),
        );
        setUnreadCount((prev) => Math.max(prev - 1, 0));
      } catch {
        // ignore marking error and still navigate
      }
    }
    setNotifOpen(false);
    navigateByNotification(notification);
  };

  const navItems = [
    { path: "/", label: t("home.nav.home"), icon: <IcHome /> },
    { path: "/blogs", label: t("home.nav.blogs"), icon: <IcDoc /> },
    {
      path: "/bookmarks",
      label: t("home.nav.bookmarks"),
      icon: <IcBookmark />,
    },
    { path: "/forums", label: t("home.nav.forums"), icon: <IcForum /> },
  ];

  const NavLink = ({ to, icon, children }) => {
    const isActive = active === to;
    return (
      <Link
        to={to}
        title={collapsed ? children : undefined}
        className={`flex items-center ${collapsed ? "justify-center" : "gap-3"} px-3 py-2.5 rounded-lg text-sm transition-all duration-150 group
          ${
            isActive
              ? "bg-violet-600/20 text-violet-300 font-medium"
              : "text-[var(--text-3)] hover:bg-[var(--bg-card)] hover:text-[var(--text-2)]"
          }`}
      >
        <span
          className={
            isActive
              ? "text-violet-400"
              : "text-[var(--text-5)] group-hover:text-[var(--text-2)]"
          }
        >
          {icon}
        </span>
        {!collapsed ? children : null}
      </Link>
    );
  };

  const handleSidebarWheel = (event) => {
    const sidebar = asideRef.current;
    if (!sidebar) return;

    const { scrollTop, scrollHeight, clientHeight } = sidebar;
    const isScrollingDown = event.deltaY > 0;
    const isScrollingUp = event.deltaY < 0;
    const reachedBottom = scrollTop + clientHeight >= scrollHeight - 1;
    const reachedTop = scrollTop <= 0;

    if ((isScrollingDown && reachedBottom) || (isScrollingUp && reachedTop)) {
      window.scrollBy({ top: event.deltaY, left: 0, behavior: "auto" });
    }
  };

  return (
    <>
    <aside
      ref={asideRef}
      onWheel={handleSidebarWheel}
      className={`fixed left-0 top-0 h-screen flex flex-col overflow-y-auto bg-[var(--bg-sidebar)] border-r border-[var(--bd-normal)] backdrop-blur-2xl z-20 transition-[width] duration-200 ${collapsed ? "w-[76px]" : "w-[220px]"}`}
    >
      {/* Logo */}
      <div
        className={`pt-5 pb-4 border-b border-[var(--bd-normal)] ${collapsed ? "px-2" : "px-5"}`}
      >
        <div
          className={`flex items-center ${collapsed ? "flex-col gap-2" : "justify-between gap-2"}`}
        >
          <div
            className={
              collapsed ? "flex items-center justify-center" : "min-w-0"
            }
          >
            {collapsed ? (
              <Link to="/" className="flex items-center justify-center w-8 h-8">
                <svg
                  viewBox="0 0 32 32"
                  fill="none"
                  className="w-8 h-8 flex-shrink-0"
                >
                  <defs>
                    <linearGradient
                      id="lgSbCollapsed"
                      x1="0"
                      y1="0"
                      x2="1"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#7C3AED" />
                      <stop offset="100%" stopColor="#2DD4BF" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="16"
                    cy="13"
                    r="7"
                    stroke="url(#lgSbCollapsed)"
                    strokeWidth="2"
                    fill="none"
                  />
                  <path
                    d="M13 13a3 3 0 016 0c0 1.5-.8 2.7-2 3.5V19h-2v-2.5C13.8 15.7 13 14.5 13 13z"
                    fill="url(#lgSbCollapsed)"
                  />
                  <path
                    d="M13 20h6M14 22h4"
                    stroke="url(#lgSbCollapsed)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M16 24.5c0 1-1 2-2.5 3M16 24.5c0 1 1 2 2.5 3"
                    stroke="url(#lgSbCollapsed)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </Link>
            ) : (
              <Logo />
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex items-center justify-center min-w-8 h-8 px-2 rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-card)] text-[11px] font-bold text-[var(--text-4)] hover:text-[var(--text-2)] hover:bg-[var(--bg-card-hover)] transition-colors flex-shrink-0"
          >
            {collapsed ? ">>" : "<<"}
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav
        className={`flex-1 min-h-0 py-3 space-y-0.5 ${collapsed ? "px-2" : "px-3"}`}
      >
        {navItems.map((item) => (
          <NavLink key={item.path} to={item.path} icon={item.icon}>
            {item.label}
          </NavLink>
        ))}

        {/* Search */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          title={collapsed ? t("home.nav.search") : undefined}
          className={`w-full flex items-center px-3 py-2.5 rounded-lg text-sm text-[var(--text-3)] hover:bg-[var(--bg-card)] hover:text-[var(--text-2)] transition-all group ${collapsed ? "justify-center" : "gap-3"}`}
        >
          <span className="text-[var(--text-5)] group-hover:text-[var(--text-2)]">
            <IcSearch />
          </span>
          {!collapsed ? (
            <>
              <span className="flex-1 text-left">{t("home.nav.search")}</span>
              <span className="text-[10px] text-[var(--text-5)] bg-[var(--bg-card)] px-1.5 py-0.5 rounded border border-[var(--bd-normal)] font-mono">
                Ctrl K
              </span>
            </>
          ) : null}
        </button>

        {/* Author */}
        <div className="pt-5 pb-1.5">
          {!collapsed ? (
            <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-[var(--text-5)]">
              {t("home.nav.author")}
            </p>
          ) : null}
        </div>
        <NavLink to="/write" icon={<IcPen />}>
          {t("home.nav.write")}
        </NavLink>
        <NavLink to="/drafts" icon={<IcDraft />}>
          {t("home.nav.drafts")}
        </NavLink>
        {/* {isAuthenticated && (
          <NavLink to="/profile" icon={<IcUser />}>
            {t("home.nav.profile")}
          </NavLink>
        )} */}

        {/* Explore */}
        <div className="pt-5 pb-1.5">
          {!collapsed ? (
            <div className="flex items-center gap-2 px-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-5)]">
                {t("home.nav.exploreSection")}
              </p>
              <span className="text-[9px] font-bold uppercase bg-teal-500/20 text-teal-400 px-1.5 py-0.5 rounded border border-teal-500/30 leading-none">
                New
              </span>
            </div>
          ) : null}
        </div>
        <NavLink to="/explore" icon={<IcGlobe />}>
          {t("home.nav.explore")}
        </NavLink>
      </nav>

      {/* Bottom */}
      <div
        className={`pb-4 pt-3 border-t border-[var(--bd-normal)] space-y-3 ${collapsed ? "px-2" : "px-3"}`}
      >
        {isAuthenticated ? (
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              title={collapsed ? t("home.nav.notifications") : undefined}
              onClick={handleOpenNotifications}
              className={`w-full flex items-center px-3 py-2.5 rounded-lg text-sm transition-all group ${collapsed ? "justify-center" : "gap-3"} ${notifOpen ? "bg-violet-600/20 text-violet-300" : "text-[var(--text-3)] hover:bg-[var(--bg-card)] hover:text-[var(--text-2)]"}`}
            >
              <span className="relative text-[var(--text-5)] group-hover:text-[var(--text-2)]">
                <IcBell />
                {unreadCount > 0 ? (
                  <span className="absolute -top-2 -right-2 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[9px] leading-4 text-center font-bold">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                ) : null}
              </span>
              {!collapsed ? (
                <span className="flex-1 text-left">{t("home.nav.notifications")}</span>
              ) : null}
            </button>

            {notifOpen ? (
              <div
                className={`absolute z-50 rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-sidebar)] backdrop-blur-xl shadow-xl overflow-hidden ${collapsed ? "left-full bottom-0 ml-2 w-80" : "left-0 right-0 bottom-full mb-1"}`}
              >
                <div className="px-3 py-2.5 border-b border-[var(--bd-normal)] flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--text-1)]">
                    {t("home.notifications.title")}
                  </p>
                  <button
                    type="button"
                    disabled={notifMarkingAll || unreadCount === 0}
                    onClick={handleMarkAllNotificationsAsRead}
                    className="text-[10px] text-violet-300 disabled:text-[var(--text-5)]"
                  >
                    {t("home.notifications.markAllRead")}
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {!notifApiAvailable ? (
                    <p className="px-3 py-3 text-xs text-[var(--text-4)]">
                      Notification API is not available.
                    </p>
                  ) : null}
                  {notifLoading && notifications.length === 0 ? (
                    <p className="px-3 py-3 text-xs text-[var(--text-4)]">
                      {t("home.notifications.loading")}
                    </p>
                  ) : null}

                  {!notifLoading && notifications.length === 0 && notifApiAvailable ? (
                    <p className="px-3 py-3 text-xs text-[var(--text-4)]">
                      {t("home.notifications.empty")}
                    </p>
                  ) : null}

                  {notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNotificationClick(item)}
                      className={`w-full text-left px-3 py-2.5 border-b border-[var(--bd-normal)]/60 hover:bg-[var(--bg-card)] transition-colors ${item.read ? "opacity-80" : "bg-violet-500/5"}`}
                    >
                      <p className="text-xs text-[var(--text-2)] leading-5">
                        {item.message}
                      </p>
                      <p className="text-[10px] text-[var(--text-5)] mt-1">
                        {formatNotificationTime(item.createdAt)}
                      </p>
                    </button>
                  ))}
                </div>
                {notifHasNext ? (
                  <button
                    type="button"
                    disabled={notifLoading}
                    onClick={() => loadNotifications(notifPage + 1, true)}
                    className="w-full px-3 py-2 text-[10px] text-violet-300 hover:bg-[var(--bg-card)] disabled:text-[var(--text-5)]"
                  >
                    {notifLoading
                      ? t("home.notifications.loading")
                      : t("home.notifications.loadMore")}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {isAuthenticated ? (
          /* ── Account widget with dropdown ── */
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              title={collapsed ? (user?.username ?? "Account") : undefined}
              className={`flex items-center w-full px-2 py-2 rounded-lg hover:bg-[var(--bg-card)] transition-all ${collapsed ? "justify-center" : "gap-2.5"}`}
            >
              {/* Avatar */}
              <div className="w-7 h-7 rounded-full bg-teal-700 flex items-center justify-center text-xs font-bold text-white flex-shrink-0 overflow-hidden">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (user?.username?.[0] ?? "?").toUpperCase()
                )}
              </div>
              {!collapsed ? (
                <>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-xs font-semibold text-[var(--text-1)] truncate">
                      {user?.username ?? "Account"}
                    </p>
                    <p className="text-[10px] text-[var(--text-5)] truncate">
                      {user?.email ?? ""}
                    </p>
                  </div>
                  <IcChevronUpDown />
                </>
              ) : null}
            </button>

            {/* Dropdown */}
            {menuOpen && (
              <div className="absolute bottom-full left-0 right-0 mb-1 rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-sidebar)] backdrop-blur-xl shadow-xl overflow-hidden z-50">
                <div className="px-3 py-2.5 border-b border-[var(--bd-normal)]">
                  <p className="text-xs font-semibold text-[var(--text-1)] truncate">
                    {user?.username ?? "Account"}
                  </p>
                  <p className="text-[10px] text-[var(--text-4)] truncate">
                    {user?.email ?? ""}
                  </p>
                </div>
                <div className="py-1">
                  {isAdmin && (
                    <button
                      onClick={() => {
                        navigate("/admin");
                        setMenuOpen(false);
                      }}
                      className="flex items-center gap-2.5 w-full px-3 py-2 text-xs text-violet-400 hover:bg-violet-500/10 transition-colors"
                    >
                      <IcShield /> {t("home.nav.adminPanel")}
                    </button>
                  )}
                  <button
                    onClick={() => {
                      navigate("/profile");
                      setMenuOpen(false);
                    }}
                    className="flex items-center gap-2.5 w-full px-3 py-2 text-xs text-[var(--text-2)] hover:bg-[var(--bg-card)] transition-colors"
                  >
                    <IcUser /> {t("home.nav.profile")}
                  </button>
                  <button
                    onClick={() => {
                      navigate("/settings");
                      setMenuOpen(false);
                    }}
                    className="flex items-center gap-2.5 w-full px-3 py-2 text-xs text-[var(--text-2)] hover:bg-[var(--bg-card)] transition-colors"
                  >
                    <IcSettings /> {t("home.nav.settings")}
                  </button>
                  <div className="my-1 border-t border-[var(--bd-normal)]" />
                  <button
                    onClick={() => {
                      logout();
                      setMenuOpen(false);
                      navigate("/");
                    }}
                    className="flex items-center gap-2.5 w-full px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <IcSignOut /> {t("home.nav.signOut")}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ── Sign in button ── */
          <Link
            to="/login"
            title={collapsed ? t("home.nav.signIn") : undefined}
            className={`flex items-center justify-center w-full py-2 rounded-lg text-sm font-semibold
                       bg-gradient-to-r from-violet-600 to-teal-500 hover:from-violet-500 hover:to-teal-400
                       text-white transition-all duration-200 shadow-lg shadow-violet-900/30 ${collapsed ? "px-0" : "px-2"}`}
          >
            {collapsed ? <IcUser /> : t("home.nav.signIn")}
          </Link>
        )}

        <div
          className={`flex items-center ${collapsed ? "justify-center" : "justify-between"} px-1`}
        >
          {!collapsed ? (
            <span className="text-[10px] text-[var(--text-5)]">
              © 2026 ThinkFlow
            </span>
          ) : null}
          <div className="flex items-center gap-1.5">
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              title={
                theme === "dark"
                  ? "Switch to Light Mode"
                  : "Switch to Dark Mode"
              }
              className="flex items-center justify-center w-6 h-6 rounded-md
                         border border-[var(--bd-normal)] bg-[var(--bg-card)]
                         hover:bg-[var(--bg-card-hover)] transition-all duration-150
                         text-[var(--text-3)]"
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>
            {/* Language toggle */}
            {collapsed ? (
              <button
                onClick={toggleLang}
                title={
                  lang === "en" ? "Chuyển sang Tiếng Việt" : "Switch to English"
                }
                className="flex items-center justify-center w-6 h-6 rounded-md border border-[var(--bd-normal)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition-all duration-150 text-[var(--text-3)]"
              >
                <IcGlobe />
              </button>
            ) : (
              <button
                onClick={toggleLang}
                title={
                  lang === "en" ? "Chuyển sang Tiếng Việt" : "Switch to English"
                }
                className="flex items-center rounded-md overflow-hidden border border-[var(--bd-normal)] text-[10px] font-bold"
              >
                <span
                  className={`px-2 py-1 transition-colors duration-150 ${lang === "vi" ? "bg-teal-500/25 text-teal-300" : "text-[var(--text-5)] hover:text-[var(--text-3)]"}`}
                >
                  VI
                </span>
                <span className="text-[var(--text-5)]">|</span>
                <span
                  className={`px-2 py-1 transition-colors duration-150 ${lang === "en" ? "bg-teal-500/25 text-teal-300" : "text-[var(--text-5)] hover:text-[var(--text-3)]"}`}
                >
                  EN
                </span>
              </button>
            )}
          </div>
        </div>

        {!collapsed ? (
          <div className="flex flex-wrap gap-x-3 gap-y-1 px-1">
            {["Terms", "Privacy", "Sitemap"].map((link) => (
              <a
                key={link}
                href="#"
                className="text-[10px] text-[var(--text-5)] hover:text-[var(--text-3)] transition-colors"
              >
                {link}
              </a>
            ))}
          </div>
        ) : null}
      </div>

    </aside>
    {searchOpen && createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-black/50 flex justify-center px-3 pt-20"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-[680px] h-fit rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-dropdown)] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Input row */}
            <div className="flex items-center gap-3 px-5 h-16 border-b border-[var(--bd-normal)]">
              <IcSearch />
              <input
                ref={searchInputRef}
                type="text"
                value={searchValue}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search in ThinkFlow"
                className="flex-1 bg-transparent outline-none text-[var(--text-2)] placeholder:text-[var(--text-5)] text-sm"
              />
              {searchLoading ? (
                <svg className="w-4 h-4 animate-spin text-[var(--text-4)]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="text-[var(--text-4)] hover:text-[var(--text-2)] text-xl leading-none"
                  aria-label="Close search"
                >×</button>
              )}
            </div>

            {/* Results */}
            {searchValue.trim() && (
              <div className="max-h-[400px] overflow-y-auto py-2">
                {searchResults.length > 0 ? (
                  searchResults.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => { navigate(`/blog/${post.id}`); setSearchOpen(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[var(--bg-dropdown-hover)] text-left transition-colors"
                    >
                      {post.thumbnailUrl ? (
                        <img src={post.thumbnailUrl} alt="" className="w-10 h-10 rounded object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded bg-[var(--bg-soft)] flex-shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-2)] truncate">{post.title}</p>
                        {post.summary && (
                          <p className="text-xs text-[var(--text-5)] truncate">{post.summary}</p>
                        )}
                      </div>
                    </button>
                  ))
                ) : !searchLoading ? (
                  <p className="text-center text-sm text-[var(--text-5)] py-6">Không tìm thấy kết quả</p>
                ) : null}
              </div>
            )}

            {/* Hint when empty */}
            {!searchValue.trim() && (
              <div className="px-4 py-4 text-xs text-[var(--text-4)]">
                Search for posts, topics...
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}


