import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLang } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import Sidebar from "./Sidebar";
import {
  checkRegisterAvailability,
  register as registerApi,
} from "../services/authService";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ASCII_ONLY_REGEX = /^[\x00-\x7F]+$/;

// ── Shared SVG icons ───────────────────────────────────────────────────────
function EyeIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-5 h-5"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-5 h-5"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg
      className="animate-spin w-4 h-4 mr-2 text-white"
      xmlns="http://www.w3.org/2000/svg"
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

// ── Password strength indicator ────────────────────────────────────────────
function PasswordStrength({ password }) {
  const score = (() => {
    if (!password) return 0;
    let s = 0;
    if (password.length >= 8) s++;
    if (/[A-Z]/.test(password)) s++;
    if (/[0-9]/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;
    return s;
  })();

  const labels = {
    en: ["", "Weak", "Fair", "Good", "Strong"],
    vi: ["", "Yếu", "Trung bình", "Khá", "Mạnh"],
  };
  const colors = [
    "",
    "bg-red-500",
    "bg-yellow-500",
    "bg-teal-400",
    "bg-teal-400",
  ];

  if (!password) return null;

  return (
    <div className="mt-2 space-y-1">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${i <= score ? colors[score] : "bg-[var(--bd-subtle)]"}`}
          />
        ))}
      </div>
    </div>
  );
}

// ── Validate ───────────────────────────────────────────────────────────────
function validate(fields, t) {
  const { username, email, password, confirmPassword, agree } = fields;
  const errors = {};
  if (!username.trim()) errors.username = "validation.usernameRequired";
  else if (username.trim().length < 3)
    errors.username = "validation.usernameMinLength";
  else if (!ASCII_ONLY_REGEX.test(username.trim()))
    errors.username = "validation.usernameNoDiacritics";
  if (!email) errors.email = "validation.emailRequired";
  else if (!EMAIL_REGEX.test(email)) errors.email = "validation.emailInvalid";
  if (!password) errors.password = "validation.passwordRequired";
  else if (password.length < 8)
    errors.password = "validation.passwordMinLength";
  else if (!ASCII_ONLY_REGEX.test(password))
    errors.password = "validation.passwordNoDiacritics";
  if (!confirmPassword)
    errors.confirmPassword = "validation.confirmPasswordRequired";
  else if (confirmPassword !== password)
    errors.confirmPassword = "validation.passwordMismatch";
  if (!agree) errors.agree = "validation.agreeRequired";
  return errors;
}

function pickValidationMessage(field, rawMessage, t) {
  const msg = String(rawMessage || "").toLowerCase();

  if (field === "username") {
    if (msg.includes("blank") || msg.includes("trống")) {
      return "validation.usernameRequired";
    }
    if (msg.includes("3") || msg.includes("50") || msg.includes("length")) {
      return "validation.usernameMinLength";
    }
    if (msg.includes("không được chứa ký tự có dấu") || msg.includes("ascii")) {
      return "validation.usernameNoDiacritics";
    }
    return "validation.usernameInvalid";
  }

  if (field === "email") {
    if (msg.includes("blank") || msg.includes("trống")) {
      return "validation.emailRequired";
    }
    if (
      msg.includes("email") ||
      msg.includes("hợp lệ") ||
      msg.includes("format")
    ) {
      return "validation.emailInvalid";
    }
    return "validation.emailInvalid";
  }

  if (field === "password") {
    if (msg.includes("blank") || msg.includes("trống")) {
      return "validation.passwordRequired";
    }
    if (msg.includes("8") || msg.includes("100") || msg.includes("length")) {
      return "validation.passwordMinLength";
    }
    if (msg.includes("không được chứa ký tự có dấu") || msg.includes("ascii")) {
      return "validation.passwordNoDiacritics";
    }
    return "validation.passwordInvalid";
  }

  return null;
}

// ── Register page ──────────────────────────────────────────────────────────
export default function Register() {
  const { t } = useLang();
  const navigate = useNavigate();
  const { login } = useAuth();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState("");
  const [checkingAvailability, setCheckingAvailability] = useState({
    username: false,
    email: false,
  });

  // Clear individual field error on change
  function clearErr(field) {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  function trError(value) {
    if (!value) return "";

    const direct = t(value);
    if (direct !== value) return direct;

    const raw = String(value).toLowerCase();

    if (
      raw.includes("vui lòng nhập tên đăng nhập") ||
      raw.includes("username is required")
    ) {
      return t("validation.usernameRequired");
    }
    if (
      raw.includes("vui lòng nhập email") ||
      raw.includes("email is required")
    ) {
      return t("validation.emailRequired");
    }
    if (
      raw.includes("vui lòng nhập mật khẩu") ||
      raw.includes("password is required")
    ) {
      return t("validation.passwordRequired");
    }
    if (
      raw.includes("vui lòng xác nhận mật khẩu") ||
      raw.includes("please confirm your password")
    ) {
      return t("validation.confirmPasswordRequired");
    }
    if (
      raw.includes("mật khẩu không khớp") ||
      raw.includes("passwords do not match")
    ) {
      return t("validation.passwordMismatch");
    }
    if (
      raw.includes("đăng ký thất bại") ||
      raw.includes("registration failed")
    ) {
      return t("register.registerFailed");
    }
    if (
      raw.includes("đăng ký thành công nhưng đăng nhập tự động thất bại") ||
      raw.includes("registered successfully but automatic sign in failed")
    ) {
      return t("register.autoLoginFailed");
    }

    return value;
  }

  function applyAvailabilityToErrors(availability) {
    const availabilityErrors = {};
    if (availability?.usernameAvailable === false) {
      availabilityErrors.username = "validation.usernameTaken";
    }
    if (availability?.emailAvailable === false) {
      availabilityErrors.email = "validation.emailTaken";
    }
    return availabilityErrors;
  }

  function mapBackendFieldError(err) {
    const mapped = {};

    if (err?.fields && typeof err.fields === "object") {
      if (err.fields.username) {
        mapped.username = pickValidationMessage(
          "username",
          err.fields.username,
          t,
        );
      }
      if (err.fields.email) {
        mapped.email = pickValidationMessage("email", err.fields.email, t);
      }
      if (err.fields.password) {
        mapped.password = pickValidationMessage(
          "password",
          err.fields.password,
          t,
        );
      }
    }

    const msg = String(err?.message || "").toLowerCase();
    if (
      err?.code === "409" ||
      msg.includes("username") ||
      msg.includes("email")
    ) {
      if (msg.includes("username")) {
        mapped.username = "validation.usernameTaken";
      }
      if (msg.includes("email")) {
        mapped.email = "validation.emailTaken";
      }
    }

    return mapped;
  }

  async function handleAvailabilityBlur(field) {
    try {
      if (field === "username") {
        const normalizedUsername = username.trim();
        if (!normalizedUsername || normalizedUsername.length < 3) return;

        setCheckingAvailability((prev) => ({ ...prev, username: true }));
        const result = await checkRegisterAvailability({
          username: normalizedUsername,
        });

        if (normalizedUsername !== username.trim()) return;

        if (result.usernameAvailable === false) {
          setErrors((prev) => ({
            ...prev,
            username: "validation.usernameTaken",
          }));
        }
      }

      if (field === "email") {
        const normalizedEmail = email.trim().toLowerCase();
        if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) return;

        setCheckingAvailability((prev) => ({ ...prev, email: true }));
        const result = await checkRegisterAvailability({
          email: normalizedEmail,
        });

        if (normalizedEmail !== email.trim().toLowerCase()) return;

        if (result.emailAvailable === false) {
          setErrors((prev) => ({
            ...prev,
            email: "validation.emailTaken",
          }));
        }
      }
    } catch (_) {
      // Skip availability hint when transient network errors happen.
    } finally {
      setCheckingAvailability((prev) => ({ ...prev, [field]: false }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate(
      { username, email, password, confirmPassword, agree },
      t,
    );
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setServerError("");
    setLoading(true);
    try {
      const normalizedUsername = username.trim();
      const normalizedEmail = email.trim().toLowerCase();

      const availability = await checkRegisterAvailability({
        username: normalizedUsername,
        email: normalizedEmail,
      });

      const availabilityErrors = applyAvailabilityToErrors(availability);

      if (Object.keys(availabilityErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...availabilityErrors }));
        setLoading(false);
        return;
      }

      await registerApi({
        username: normalizedUsername,
        email: normalizedEmail,
        password,
      });

      try {
        await login({ username: normalizedUsername, password });
        navigate("/");
        return;
      } catch (_) {
        setLoading(false);
        setSuccess(true);
        setServerError("register.autoLoginFailed");
        return;
      }
    } catch (err) {
      const mapped = mapBackendFieldError(err);
      if (Object.keys(mapped).length > 0) {
        setErrors((prev) => ({ ...prev, ...mapped }));
      } else {
        setServerError("register.registerFailed");
      }

      setLoading(false);
    }
  }

  const inputBase =
    "w-full rounded-lg bg-[var(--bg-card)] border border-[var(--bd-input)] px-4 py-3 text-sm text-[var(--text-1)] " +
    "placeholder-[var(--text-4)] outline-none transition-all duration-200 " +
    "hover:border-[var(--bd-strong)] focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30";

  const inputError =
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
        className="min-h-screen flex flex-col items-center justify-center px-4 py-16"
        style={{ marginLeft: "var(--sidebar-width, 220px)" }}
      >
        <div
          className="animate-slide-up w-full max-w-[440px]
                        rounded-2xl border border-[var(--bd-normal)]
                        bg-[var(--bg-card)] backdrop-blur-xl
                        shadow-[0_8px_48px_rgba(0,0,0,0.5)]
                        px-8 py-10"
        >
          {success ? (
            /* ── Success state ── */
            <div className="text-center py-4 space-y-4">
              <div
                className="mx-auto w-16 h-16 rounded-full bg-teal-500/20 border-2 border-teal-400/40
                              flex items-center justify-center"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-8 h-8 text-teal-400"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-[var(--text-1)]">
                {t("register.title")} ✓
              </h2>
              <p className="text-sm text-[var(--text-3)]">{email}</p>
              <Link
                to="/login"
                className="inline-block mt-2 px-6 py-2.5 rounded-lg text-sm font-semibold
                           bg-gradient-to-r from-violet-600 to-teal-500
                           hover:from-violet-500 hover:to-teal-400
                           text-white transition-all duration-200 active:scale-[0.98]"
              >
                {t("register.signIn")}
              </Link>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="mb-7">
                <h2 className="text-xl font-bold text-[var(--text-1)]">
                  {t("register.title")}
                </h2>
                <p className="mt-1 text-sm text-[var(--text-4)]">
                  {t("register.subtitle")}
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {/* Username */}
                <div>
                  <input
                    type="text"
                    autoComplete="username"
                    placeholder={t("register.usernamePlaceholder")}
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      clearErr("username");
                    }}
                    onBlur={() => handleAvailabilityBlur("username")}
                    className={`${inputBase} ${errors.username ? inputError : ""}`}
                  />
                  {errors.username && (
                    <p className="mt-1.5 text-xs text-red-400">
                      {trError(errors.username)}
                    </p>
                  )}
                  {!errors.username && checkingAvailability.username && (
                    <p className="mt-1.5 text-xs text-[var(--text-4)]">
                      {t("register.checkingAvailability")}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder={t("register.emailPlaceholder")}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearErr("email");
                    }}
                    onBlur={() => handleAvailabilityBlur("email")}
                    className={`${inputBase} ${errors.email ? inputError : ""}`}
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-red-400">
                      {trError(errors.email)}
                    </p>
                  )}
                  {!errors.email && checkingAvailability.email && (
                    <p className="mt-1.5 text-xs text-[var(--text-4)]">
                      {t("register.checkingAvailability")}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder={t("register.passwordPlaceholder")}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        clearErr("password");
                      }}
                      className={`${inputBase} pr-11 ${errors.password ? inputError : ""}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-4)] hover:text-[var(--text-2)] transition-colors duration-150"
                      aria-label={showPassword ? "Hide" : "Show"}
                    >
                      {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                  {/* Strength meter */}
                  <PasswordStrength password={password} />
                  {errors.password && (
                    <p className="mt-1.5 text-xs text-red-400">
                      {trError(errors.password)}
                    </p>
                  )}
                </div>

                {/* Confirm password */}
                <div>
                  <div className="relative">
                    <input
                      type={showConfirm ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder={t("register.confirmPasswordPlaceholder")}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        clearErr("confirmPassword");
                      }}
                      className={`${inputBase} pr-11 ${errors.confirmPassword ? inputError : ""}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-4)] hover:text-[var(--text-2)] transition-colors duration-150"
                      aria-label={showConfirm ? "Hide" : "Show"}
                    >
                      {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="mt-1.5 text-xs text-red-400">
                      {trError(errors.confirmPassword)}
                    </p>
                  )}
                </div>

                {/* Agree to terms */}
                <div>
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={agree}
                      onChange={(e) => {
                        setAgree(e.target.checked);
                        clearErr("agree");
                      }}
                      className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 rounded border-gray-600 bg-transparent accent-teal-500 cursor-pointer"
                    />
                    <span className="text-xs text-[var(--text-3)] leading-relaxed">
                      {t("register.agreePrefix")}{" "}
                      <a
                        href="#"
                        className="text-teal-400 hover:text-teal-300 hover:underline"
                      >
                        {t("register.terms")}
                      </a>{" "}
                      {t("register.and")}{" "}
                      <a
                        href="#"
                        className="text-teal-400 hover:text-teal-300 hover:underline"
                      >
                        {t("register.privacy")}
                      </a>
                    </span>
                  </label>
                  {errors.agree && (
                    <p className="mt-1.5 text-xs text-red-400">
                      {trError(errors.agree)}
                    </p>
                  )}
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center
                             bg-gradient-to-r from-violet-600 to-teal-500
                             hover:from-violet-500 hover:to-teal-400
                             text-white text-sm font-semibold rounded-lg py-3 mt-1
                             transition-all duration-200 active:scale-[0.98]
                             focus:outline-none focus:ring-2 focus:ring-teal-500
                             focus:ring-offset-2 focus:ring-offset-transparent
                             disabled:opacity-55 disabled:cursor-not-allowed"
                >
                  {loading && <Spinner />}
                  {loading
                    ? t("register.registering")
                    : t("register.registerButton")}
                </button>

                {serverError && (
                  <p className="text-xs text-red-400 mt-2">
                    {trError(serverError)}
                  </p>
                )}
              </form>

              <p className="mt-7 text-xs text-[var(--text-3)]">
                {t("register.hasAccount")}{" "}
                <Link
                  to="/login"
                  className="text-teal-400 hover:text-teal-300 transition-colors hover:underline font-medium"
                >
                  {t("register.signIn")}
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
