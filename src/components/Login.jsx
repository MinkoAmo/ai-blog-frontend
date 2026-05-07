import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useLang } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import Sidebar from "./Sidebar";

// â”€â”€ Email regex â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ASCII_ONLY_REGEX = /^[\x00-\x7F]+$/;

// â”€â”€ Spinner â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function Spinner() {
  return (
    <svg
      className="animate-spin w-4 h-4 mr-2 text-white"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
      />
    </svg>
  );
}

// â”€â”€ Eye icons â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function EyeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function EyeOffIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

// â”€â”€ Social icons â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 flex-shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}
function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="#0A66C2" className="w-5 h-5 flex-shrink-0">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}
function GithubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="w-5 h-5 flex-shrink-0"
    >
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}
function MailIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-5 h-5 flex-shrink-0"
    >
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  );
}

// â”€â”€ Main Login â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function Login() {
  const { t } = useLang();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [lockedModalOpen, setLockedModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const oauthError = searchParams.get("oauthError");
    if (oauthError) {
      setServerError(decodeURIComponent(oauthError));
      setShowEmailForm(true);
    }
  }, [searchParams]);

  function startOAuth(provider) {
    window.location.href = `/oauth2/authorization/${provider}`;
  }

  function trError(value) {
    if (!value) return "";

    const direct = t(value);
    if (direct !== value) return direct;

    const raw = String(value).toLowerCase();
    if (
      raw.includes("sai tên dang nh?p") ||
      raw.includes("invalid username") ||
      raw.includes("sai username")
    ) {
      return t("login.invalidCredentials");
    }
    if (raw.includes("vui lòng dang nh?p") || raw.includes("please sign in")) {
      return t("login.unauthorized");
    }
    if (raw.includes("dang nh?p th?t b?i") || raw.includes("sign in failed")) {
      return t("login.loginFailed");
    }

    return value;
  }

  function mapLoginError(err) {
    const message = String(err?.message || "").toLowerCase();
    if (message.includes("tài khoản đã bị khóa") || message.includes("account") && message.includes("locked")) {
      return t("login.accountLocked");
    }
    if (err?.code === "403") return t("login.accountLocked");
    if (err?.code === "400") return t("login.invalidCredentials");
    if (err?.code === "401") return t("login.unauthorized");
    return t("login.loginFailed");
  }

  function validate() {
    const e = {};
    if (!username.trim()) e.username = "validation.usernameOrEmailRequired";
    else if (!ASCII_ONLY_REGEX.test(username.trim()))
      e.username = "validation.usernameNoDiacritics";
    if (!password) e.password = "validation.passwordRequired";
    else if (password.length < 6) e.password = "validation.passwordMinLength";
    else if (!ASCII_ONLY_REGEX.test(password))
      e.password = "validation.passwordNoDiacritics";
    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setLoading(true);
    setServerError("");
    try {
      await login({ username: username.trim(), password, rememberMe });
      navigate("/");
    } catch (err) {
      const mapped = mapLoginError(err);
      setServerError(mapped);
      if (mapped === t("login.accountLocked")) {
        setLockedModalOpen(true);
      }
    } finally {
      setLoading(false);
    }
  }

  const inputBase =
    "w-full rounded-lg bg-[var(--bg-card)] border border-[var(--bd-strong)] px-4 py-2.5 text-sm text-[var(--text-1)] " +
    "placeholder-[var(--text-4)] outline-none transition-all duration-200 " +
    "hover:border-[var(--bd-input)] focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30";
  const inputError = "border-red-500/70 focus:border-red-500";

  const socialBtn =
    "w-full flex items-center gap-3 px-5 py-3 rounded-xl border border-[var(--bd-strong)] bg-[var(--bg-card)] " +
    "hover:bg-[var(--bg-card-hover)] hover:border-[var(--bd-input)] transition-all duration-200 text-sm font-medium text-[var(--text-2)]";

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)] transition-colors duration-300">
      {/* Blobs */}
      <div className="blob blob1" />
      <div className="blob blob2" />
      <div className="blob blob3" />
      <div className="blob blob4" />
      <div className="blob blob5" />

      <Sidebar />

      <main
        className="min-h-screen flex flex-col items-center justify-center px-4 py-16"
        style={{ marginLeft: "var(--sidebar-width, 220px)" }}
      >
        {/* Card */}
        <div className="w-full max-w-[400px] rounded-2xl border border-[var(--bd-med)] bg-[var(--bg-card)] backdrop-blur-2xl shadow-[0_8px_56px_rgba(0,0,0,0.6)] px-8 py-9 animate-slide-up">
          {!showEmailForm ? (
            /* â”€â”€ Social options â”€â”€ */
            <>
              <h1 className="text-xl font-bold text-[var(--text-1)] text-center mb-8 leading-snug">
                {t("login.title")}
              </h1>

              <div className="space-y-3">
                <button
                  type="button"
                  className={socialBtn}
                  onClick={() => startOAuth("google")}
                >
                  <GoogleIcon />
                  <span className="flex-1 text-center">
                    {t("login.withGoogle")}
                  </span>
                </button>

                <button
                  type="button"
                  className={socialBtn}
                  onClick={() => startOAuth("linkedin")}
                >
                  <LinkedInIcon />
                  <span className="flex-1 text-center">
                    {t("login.withLinkedIn")}
                  </span>
                </button>

                {/* <button className={socialBtn}>
                  <GithubIcon />
                  <span className="flex-1 text-center">
                    {t("login.withGithub")}
                  </span>
                </button> */}

                <div className="flex items-center gap-3 py-1">
                  <div className="flex-1 h-px bg-[var(--bd-normal)]" />
                  <span className="text-xs text-[var(--text-5)] uppercase tracking-widest">
                    {t("login.orDivider")}
                  </span>
                  <div className="flex-1 h-px bg-[var(--bd-normal)]" />
                </div>

                <button
                  onClick={() => setShowEmailForm(true)}
                  className="w-full flex items-center gap-3 px-5 py-3 rounded-xl font-semibold text-sm text-white
                             bg-gradient-to-r from-violet-600 to-teal-500 hover:from-violet-500 hover:to-teal-400
                             transition-all duration-200 shadow-lg shadow-violet-900/40 hover:-translate-y-0.5"
                >
                  <MailIcon />
                  <span className="flex-1 text-center">
                    {t("login.withAccount")}
                  </span>
                </button>
              </div>

              <p className="mt-6 text-center text-xs text-gray-600">
                {t("login.noAccount")}{" "}
                <Link
                  to="/register"
                  className="text-teal-400 hover:text-teal-300 font-semibold transition-colors"
                >
                  {t("login.createOne")}
                </Link>
              </p>
            </>
          ) : (
            /* â”€â”€ Email form â”€â”€ */
            <>
              <button
                onClick={() => {
                  setShowEmailForm(false);
                  setErrors({});
                }}
                className="flex items-center gap-1.5 text-xs text-[var(--text-4)] hover:text-[var(--text-2)] mb-6 transition-colors"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  className="w-3.5 h-3.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
                {t("login.backToOptions")}
              </button>

              <h1 className="text-xl font-bold text-[var(--text-1)] text-center mb-7">
                {t("login.emailFormTitle")}
              </h1>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {/* Server-level error */}
                {serverError && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5">
                    <svg
                      className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5"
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
                    <p className="text-xs text-red-400 leading-relaxed">
                      {trError(serverError)}
                    </p>
                  </div>
                )}

                <div>
                  <input
                    type="text"
                    autoComplete="username"
                    placeholder={t("login.usernamePlaceholder")}
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (errors.username)
                        setErrors((p) => ({ ...p, username: "" }));
                      if (serverError) setServerError("");
                    }}
                    className={`${inputBase} ${errors.username ? inputError : ""}`}
                  />
                  {errors.username && (
                    <p className="mt-1.5 text-xs text-red-400">
                      {trError(errors.username)}
                    </p>
                  )}
                </div>

                <div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder={t("login.passwordPlaceholder")}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password)
                          setErrors((p) => ({ ...p, password: "" }));
                      }}
                      className={`${inputBase} pr-10 ${errors.password ? inputError : ""}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                    >
                      {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1.5 text-xs text-red-400">
                      {trError(errors.password)}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 cursor-pointer select-none text-[var(--text-3)]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-3.5 h-3.5 rounded accent-teal-500"
                    />
                    {t("login.rememberMe")}
                  </label>
                  <a
                    href="#"
                    className="text-teal-400 hover:text-teal-300 transition-colors"
                  >
                    {t("login.forgotPassword")}
                  </a>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center py-2.5 rounded-lg font-semibold text-sm text-white
                             bg-gradient-to-r from-violet-600 to-teal-500 hover:from-violet-500 hover:to-teal-400
                             disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200
                             shadow-lg shadow-violet-900/40 hover:-translate-y-0.5 disabled:hover:translate-y-0"
                >
                  {loading ? (
                    <>
                      <Spinner />
                      {t("login.loggingIn")}
                    </>
                  ) : (
                    t("login.loginButton")
                  )}
                </button>
              </form>

              <p className="mt-6 text-center text-xs text-gray-600">
                {t("login.noAccount")}{" "}
                <Link
                  to="/register"
                  className="text-teal-400 hover:text-teal-300 font-semibold transition-colors"
                >
                  {t("login.createOne")}
                </Link>
              </p>
            </>
          )}
        </div>

        {/* Testimonial */}
        <div className="mt-8 w-full max-w-[400px] flex gap-3">
          <div className="w-9 h-9 rounded-full flex-shrink-0 bg-gradient-to-br from-violet-600 to-teal-500 flex items-center justify-center text-[11px] font-bold text-white">
            GR
          </div>
          <div>
            <p className="text-sm text-[var(--text-3)] leading-relaxed italic">
              {t("login.testimonial")}
            </p>
            <p className="mt-2 text-xs text-[var(--text-5)]">
              {t("login.testimonialAuthor")}
            </p>
          </div>
        </div>
      </main>

      {lockedModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-[1px]"
            onClick={() => setLockedModalOpen(false)}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-red-500/40 bg-[var(--bg-card)] shadow-2xl p-5">
            <h3 className="text-base font-semibold text-[var(--text-1)]">
              {t("login.lockedModalTitle")}
            </h3>
            <p className="mt-2 text-sm text-[var(--text-3)]">
              {t("login.lockedModalDesc")}
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setLockedModalOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-[var(--bd-normal)] text-sm text-[var(--text-2)] hover:bg-[var(--bg-soft)]"
              >
                {t("login.lockedModalClose")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


