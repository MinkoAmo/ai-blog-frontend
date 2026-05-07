import { useState, useEffect, useRef } from "react";
import { useLang } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import {
  getMyStats,
  requestEmailVerificationOtp,
  updateMe,
  verifyEmailVerificationOtp,
} from "../services/authService";
import {
  useBeforeUnload,
  useNavigate,
} from "react-router-dom";
import Sidebar from "./Sidebar";

const USERNAME_REGEX = /^[a-zA-Z0-9_-]+$/;
const OTP_REGEX = /^\d{6}$/;
const APP_TIME_ZONE = "Asia/Bangkok";
const DEFAULT_STATS = Object.freeze({
  postCount: 0,
  bookmarkCount: 0,
  draftCount: 0,
  threadCount: 0,
  commentCount: 0,
  followedThreadCount: 0,
  followedTagCount: 0,
  followerCount: 0,
  followingCount: 0,
});

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function normalizeStats(data) {
  return {
    postCount: toNumber(data?.postCount),
    bookmarkCount: toNumber(data?.bookmarkCount),
    draftCount: toNumber(data?.draftCount),
    threadCount: toNumber(data?.threadCount),
    commentCount: toNumber(data?.commentCount),
    followedThreadCount: toNumber(data?.followedThreadCount),
    followedTagCount: toNumber(data?.followedTagCount),
    followerCount: toNumber(data?.followerCount),
    followingCount: toNumber(data?.followingCount),
  };
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: APP_TIME_ZONE,
  });
}

function formatDateTime(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: APP_TIME_ZONE,
  });
}

function formatDuration(totalSeconds) {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function buildOtpSentMessage(template, email, minutes) {
  return String(template)
    .replace("{email}", email ?? "")
    .replace("{minutes}", String(minutes ?? 10));
}

function validate(fields, t) {
  const { username, bio } = fields;
  const errors = {};
  if (!username.trim()) errors.username = t("profile.usernameRequired");
  else if (username.trim().length < 3)
    errors.username = t("profile.usernameMinLength");
  else if (!USERNAME_REGEX.test(username.trim()))
    errors.username = t("profile.usernameInvalid");
  if (bio.length > 200) errors.bio = t("profile.bioMaxLength");
  return errors;
}

// ── Section card wrapper ───────────────────────────────────────────────────
function SectionCard({ icon, title, children }) {
  return (
    <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] backdrop-blur-xl px-6 py-5">
      <h2 className="text-sm font-semibold text-[var(--text-1)] mb-5 flex items-center gap-2">
        <span className="w-6 h-6 rounded-md bg-violet-500/20 flex items-center justify-center text-violet-400">
          {icon}
        </span>
        {title}
      </h2>
      {children}
    </div>
  );
}

// -- Profile page ───────────────────────────────────────────────────────────
export default function Profile() {
  const { t } = useLang();
  const { user, accessToken, isAuthenticated, setUser } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [serverError, setServerError] = useState("");
  const [stats, setStats] = useState(DEFAULT_STATS);

  // Email verification OTP
  const [otpCode, setOtpCode] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpInfo, setOtpInfo] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpExpiresInSec, setOtpExpiresInSec] = useState(0);
  const [unsavedLeaveModalOpen, setUnsavedLeaveModalOpen] = useState(false);
  const [pendingLeaveAction, setPendingLeaveAction] = useState(null);
  const bypassUnsavedGuardRef = useRef(false);

  // Populate fields once user is loaded
  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (user) {
      setUsername(user.username ?? "");
      setBio(user.bio ?? "");
      setOtpError("");
      setOtpInfo("");
      setOtpSent(false);
      setOtpCode("");
      setOtpModalOpen(false);
      setOtpExpiresInSec(0);
    }
  }, [user]);

  useEffect(() => {
    if (!otpModalOpen || otpExpiresInSec <= 0) return undefined;
    const id = window.setInterval(() => {
      setOtpExpiresInSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [otpModalOpen, otpExpiresInSec]);

  useEffect(() => {
    let active = true;

    async function loadStats() {
      if (!accessToken) {
        if (active) setStats(DEFAULT_STATS);
        return;
      }
      try {
        const data = await getMyStats(accessToken);
        if (active) setStats(normalizeStats(data));
      } catch {
        if (active) {
          setStats(DEFAULT_STATS);
        }
      }
    }

    loadStats();
    return () => {
      active = false;
    };
  }, [accessToken]);

  const joinedAt = formatDate(user?.createdAt);
  const lastUpdatedAt = formatDateTime(user?.updatedAt);
  const hasUnsavedProfileChanges = Boolean(
    user &&
      (username.trim() !== (user.username ?? "").trim() ||
        bio !== (user.bio ?? "")),
  );

  useBeforeUnload((event) => {
    if (bypassUnsavedGuardRef.current) return;
    if (!hasUnsavedProfileChanges || loading) return;
    event.preventDefault();
    event.returnValue = "";
  });

  useEffect(() => {
    if (!hasUnsavedProfileChanges || loading) return undefined;
    const requestLeave = (action) => {
      setPendingLeaveAction(action);
      setUnsavedLeaveModalOpen(true);
    };

    const onDocumentClickCapture = (event) => {
      if (bypassUnsavedGuardRef.current) return;
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = event.target?.closest?.("a[href]");
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("javascript:")) return;

      const next = new URL(anchor.href, window.location.href);
      const current = new URL(window.location.href);
      const sameLocation =
        next.pathname === current.pathname &&
        next.search === current.search &&
        next.hash === current.hash;

      if (sameLocation) return;

      event.preventDefault();
      event.stopPropagation();
      requestLeave({ type: "href", href: anchor.href });
    };

    document.addEventListener("click", onDocumentClickCapture, true);

    const onPopState = () => {
      if (bypassUnsavedGuardRef.current) return;
      window.history.go(1);
      requestLeave({ type: "back" });
    };
    window.addEventListener("popstate", onPopState);

    return () => {
      document.removeEventListener("click", onDocumentClickCapture, true);
      window.removeEventListener("popstate", onPopState);
    };
  }, [hasUnsavedProfileChanges, loading, t]);

  function cancelPendingLeave() {
    setUnsavedLeaveModalOpen(false);
    setPendingLeaveAction(null);
  }

  function confirmPendingLeave() {
    const action = pendingLeaveAction;
    setUnsavedLeaveModalOpen(false);
    setPendingLeaveAction(null);
    if (!action) return;

    bypassUnsavedGuardRef.current = true;
    window.setTimeout(() => {
      bypassUnsavedGuardRef.current = false;
    }, 500);

    if (action.type === "href" && action.href) {
      window.location.assign(action.href);
      return;
    }

    if (action.type === "back") {
      window.history.back();
    }
  }

  function clearErr(field) {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  async function handleSendOtp() {
    if (!accessToken || user?.emailVerified) return;
    setOtpSending(true);
    setOtpError("");
    setOtpInfo("");
    try {
      const data = await requestEmailVerificationOtp(accessToken);
      setOtpSent(true);
      const expiresIn = Math.max(0, Number(data?.expiresInSeconds ?? 600));
      setOtpExpiresInSec(expiresIn);
      const minutes = Math.max(
        1,
        Math.floor(expiresIn / 60),
      );
      setOtpInfo(
        buildOtpSentMessage(
          t("profile.otpSent"),
          data?.email ?? user?.email ?? "",
          minutes,
        ),
      );
    } catch (err) {
      setOtpError(err?.message ?? t("profile.otpRequestFailed"));
    } finally {
      setOtpSending(false);
    }
  }

  async function handleOpenOtpModal() {
    setOtpModalOpen(true);
    setOtpCode("");
    setOtpError("");
    setOtpInfo("");
    await handleSendOtp();
  }

  async function handleVerifyOtp() {
    if (!accessToken || user?.emailVerified) return;
    if (!OTP_REGEX.test(otpCode.trim())) {
      setOtpError(t("profile.otpInvalid"));
      return;
    }

    setOtpVerifying(true);
    setOtpError("");
    setOtpInfo("");
    try {
      const updated = await verifyEmailVerificationOtp(
        accessToken,
        otpCode.trim(),
      );
      setUser(updated);
      setOtpInfo(t("profile.otpVerified"));
      setOtpSent(false);
      setOtpCode("");
    } catch (err) {
      setOtpError(err?.message ?? t("profile.otpVerifyFailed"));
    } finally {
      setOtpVerifying(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate({ username, bio }, t);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    setServerError("");
    try {
      const updated = await updateMe(accessToken, {
        username: username.trim(),
        email: user.email,
        bio: bio || null,
      });
      setUser(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 3500);
    } catch (err) {
      if (err?.fields?.username) {
        setErrors({ username: err.fields.username });
      } else if (err?.message?.toLowerCase().includes("username")) {
        setErrors({ username: err.message });
      } else {
        setServerError(err?.message ?? t("profile.saveFailed"));
      }
    } finally {
      setLoading(false);
    }
  }

  const inputBase =
    "w-full rounded-lg bg-[var(--bg-card)] border border-[var(--bd-input)] px-4 py-3 text-sm text-[var(--text-1)] " +
    "placeholder-[var(--text-4)] outline-none transition-all duration-200 " +
    "hover:border-[var(--bd-strong)] focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30";

  const inputErr =
    "border-red-500/70 focus:border-red-500 focus:ring-red-500/20";

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)] transition-colors duration-300">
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
        <div className="max-w-2xl mx-auto px-5 py-8 space-y-4">

          {/* ── Header card ── */}
          <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] backdrop-blur-xl px-5 py-4 flex items-center gap-4">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.username}
                className="w-12 h-12 rounded-full object-cover ring-2 ring-violet-500/40 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-600 to-teal-500 flex items-center justify-center text-white text-sm font-bold select-none shrink-0">
                {(user?.username ?? "?").slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[var(--text-1)] truncate">{user?.username ?? "—"}</p>
              <p className="text-xs text-[var(--text-4)] truncate">{user?.email ?? "—"}</p>
              <p className="text-xs text-[var(--text-4)]">{t("profile.joinedOn")} {joinedAt}</p>
            </div>
            {user?.emailVerified ? (
              <span className="shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                ✓ {t("profile.emailVerified")}
              </span>
            ) : (
              <button
                type="button"
                onClick={handleOpenOtpModal}
                className="shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 transition-colors"
              >
                {t("profile.verifyEmailAction")}
              </button>
            )}
          </div>

          {/* ── Stats ── */}
          <SectionCard
            icon={<svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>}
            title={t("profile.title")}
          >
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: t("profile.statsPosts"), value: stats.postCount },
                { label: t("profile.statsBookmarks"), value: stats.bookmarkCount },
                { label: t("profile.statsDrafts"), value: stats.draftCount },
                { label: t("profile.statsThreads"), value: stats.threadCount },
                { label: t("profile.statsComments"), value: stats.commentCount },
                { label: t("profile.statsFollowers"), value: stats.followerCount },
                { label: t("profile.statsFollowingUsers"), value: stats.followingCount },
                { label: t("profile.statsFollowedTags"), value: stats.followedTagCount },
                { label: t("profile.statsFollowedThreads"), value: stats.followedThreadCount },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="rounded-xl bg-[var(--bg-page)] border border-[var(--bd-subtle)] px-3 py-2 text-center"
                >
                  <p className="text-base font-bold text-[var(--text-1)]">{value}</p>
                  <p className="text-[11px] text-[var(--text-4)] mt-0.5 leading-tight">{label}</p>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* ── Edit profile ── */}
          <SectionCard
            icon={<svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>}
            title={t("profile.infoSection")}
          >
            <form onSubmit={handleSubmit} noValidate className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-3)] mb-1">
                  {t("profile.usernameLabel")}
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); clearErr("username"); }}
                  className={`${inputBase} ${errors.username ? inputErr : ""}`}
                  placeholder={t("profile.usernamePlaceholder")}
                  maxLength={50}
                  autoComplete="username"
                />
                {errors.username && <p className="mt-1 text-xs text-red-400">{errors.username}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-3)] mb-1">
                  {t("profile.bioLabel")}
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => { setBio(e.target.value); clearErr("bio"); }}
                  className={`${inputBase} resize-none h-20 ${errors.bio ? inputErr : ""}`}
                  placeholder={t("profile.bioPlaceholder")}
                  maxLength={200}
                />
                <div className="flex items-center justify-between mt-0.5">
                  {errors.bio ? <p className="text-xs text-red-400">{errors.bio}</p> : <span />}
                  <span className="text-xs text-[var(--text-4)]">{bio.length}/200</span>
                </div>
              </div>

              {serverError && <p className="text-xs text-red-400">{serverError}</p>}

              <div className="flex items-center justify-between pt-0.5">
                <p className="text-xs text-[var(--text-4)]">{t("profile.updatedOn")} {lastUpdatedAt}</p>
                <button
                  type="submit"
                  disabled={loading || !hasUnsavedProfileChanges}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-violet-600 to-teal-500 text-white disabled:opacity-40 hover:opacity-90 transition-opacity"
                >
                  {loading ? t("profile.saving") : saved ? t("profile.saveSuccess") : t("profile.saveButton")}
                </button>
              </div>
            </form>
          </SectionCard>

        </div>
      </main>

      {otpModalOpen && !user?.emailVerified && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setOtpModalOpen(false)}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-1)]">
                  {t("profile.otpModalTitle")}
                </h3>
                <p className="text-xs text-[var(--text-4)] mt-1">
                  {user?.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOtpModalOpen(false)}
                className="text-[var(--text-4)] hover:text-[var(--text-2)] text-sm"
              >
                ?
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-4)]">{t("profile.otpExpiresIn")}</span>
                <span
                  className={`font-semibold ${
                    otpExpiresInSec <= 30 ? "text-amber-300" : "text-teal-300"
                  }`}
                >
                  {formatDuration(otpExpiresInSec)}
                </span>
              </div>

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                placeholder={t("profile.otpPlaceholder")}
                className={inputBase}
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={otpSending}
                  className="px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--bd-input)] text-[var(--text-3)] hover:bg-[var(--bg-card-hover)] disabled:opacity-50"
                >
                  {otpSending ? t("profile.sendingOtp") : t("profile.sendOtp")}
                </button>
                <button
                  type="button"
                  onClick={handleVerifyOtp}
                  disabled={otpVerifying}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-violet-600 to-teal-500 text-white disabled:opacity-50"
                >
                  {otpVerifying ? t("profile.verifyingOtp") : t("profile.verifyOtp")}
                </button>
              </div>

              {otpInfo && <p className="text-xs text-teal-400">{otpInfo}</p>}
              {otpError && <p className="text-xs text-red-400">{otpError}</p>}
            </div>
          </div>
        </div>
      )}

      {unsavedLeaveModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={cancelPendingLeave}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-5 shadow-2xl">
            <h3 className="text-sm font-semibold text-[var(--text-1)]">
              Unsaved changes
            </h3>
            <p className="mt-2 text-xs text-[var(--text-4)]">
              {t("profile.unsavedChangesPrompt")}
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={cancelPendingLeave}
                className="px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--bd-input)] text-[var(--text-3)] hover:bg-[var(--bg-card-hover)]"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={confirmPendingLeave}
                className="px-3 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-violet-600 to-teal-500 text-white"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

















