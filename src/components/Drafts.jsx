import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LanguageContext";
import Sidebar from "./Sidebar";
import { deleteAuthorPost, getMyPosts } from "../services/postService";

function AuthGate() {
  const navigate = useNavigate();
  return (
    <div className="flex-1 flex items-center justify-center px-4">
      <div className="max-w-sm w-full text-center">
        <div className="w-16 h-16 rounded-2xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center mx-auto mb-6">
          <svg
            className="w-8 h-8 text-violet-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
            />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-[var(--text-1)] mb-2">
          Sign in to view your drafts
        </h2>
        <p className="text-sm text-[var(--text-3)] mb-8">
          Your draft posts are saved here. Sign in to continue writing.
        </p>
        <div className="flex flex-col gap-3">
          <button
            onClick={() => navigate("/login")}
            className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors"
          >
            Sign in
          </button>
          <button
            onClick={() => navigate("/register")}
            className="w-full py-2.5 rounded-lg border border-[var(--bd-normal)] text-[var(--text-2)] text-sm font-medium hover:bg-[var(--bg-card)] transition-colors"
          >
            Create account
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Drafts() {
  const { t } = useLang();
  const { isAuthenticated, accessToken } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { replace: true, state: { from: "/drafts" } });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;
    let mounted = true;
    setLoading(true);
    setError("");
    getMyPosts(accessToken, { pageNumber: 1, pageSize: 50 })
      .then((data) => {
        if (!mounted) return;
        const items = data?.content ?? [];
        const onlyDrafts = items.filter(
          (item) => String(item?.status || "").toLowerCase() === "draft",
        );
        setDrafts(onlyDrafts);
      })
      .catch((e) => {
        if (!mounted) return;
        setError(e?.message || t("draftsPage.loadFailed"));
        setDrafts([]);
      })
      .finally(() => {
        if (!mounted) return;
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [isAuthenticated, accessToken, t]);

  useEffect(() => {
    const toastState = location.state?.toast;
    if (!toastState?.message) return;

    setToast({
      type: toastState.type || "success",
      text: toastState.message,
    });

    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);

    navigate(location.pathname, { replace: true, state: {} });
  }, [location, navigate]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !accessToken) return;
    const postId = String(deleteTarget.id);
    try {
      setDeletingId(postId);
      await deleteAuthorPost(accessToken, postId);
      setDrafts((prev) => prev.filter((d) => String(d.id) !== postId));
      setToast({
        type: "success",
        text: "Draft deleted",
      });
    } catch (e) {
      setToast({
        type: "error",
        text: e?.message || "Failed to delete draft.",
      });
    } finally {
      setDeletingId(null);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)] flex flex-col relative overflow-hidden">
      <div className="blob blob1" />
      <div className="blob blob2" />
      <div className="blob blob3" />
      <div className="blob blob4" />
      <div className="blob blob5" />

      <Sidebar />
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[120] animate-[slideDown_.25s_ease-out]">
          <div
            className={`rounded-lg border px-4 py-2.5 text-sm shadow-xl ${
              toast.type === "success"
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
                : "border-red-400/40 bg-red-500/15 text-red-100"
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}
      <div
        className="flex flex-col min-h-screen relative z-10"
        style={{ marginLeft: "var(--sidebar-width, 220px)" }}
      >
        {!isAuthenticated ? null : (
          <div className="max-w-3xl mx-auto w-full px-8 py-12">
            <div className="mb-8 flex items-center justify-between gap-3">
              <h1 className="text-2xl font-bold text-[var(--text-1)]">
                {t("draftsPage.title")}
              </h1>
              <Link
                to="/write"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-violet-400/35 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25 transition-colors text-sm font-semibold"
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
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                New
              </Link>
            </div>
            {loading ? (
              <p className="text-sm text-[var(--text-4)]">{t("draftsPage.loading")}</p>
            ) : error ? (
              <p className="text-sm text-red-400">{error}</p>
            ) : drafts.length === 0 ? (
              <p className="text-sm text-[var(--text-4)]">{t("draftsPage.empty")}</p>
            ) : (
              <div className="space-y-3">
                {drafts.map((post) => (
                  <div
                    key={post.id}
                    className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] px-4 py-3 transition-colors flex items-center gap-3"
                  >
                    <Link
                      to={`/write?draftId=${encodeURIComponent(post.id)}`}
                      className="min-w-0 flex-1"
                    >
                      <p className="text-sm font-semibold text-[var(--text-1)] line-clamp-1">
                        {post.title || t("draftsPage.untitled")}
                      </p>
                      <p className="text-xs text-[var(--text-4)] mt-1">
                        {post.updatedAt
                          ? new Date(post.updatedAt).toLocaleString()
                          : post.createdAt
                            ? new Date(post.createdAt).toLocaleString()
                          : t("draftsPage.fallbackDate")}
                      </p>
                    </Link>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/write?draftId=${encodeURIComponent(post.id)}`}
                        className="w-8 h-8 rounded-lg border border-[var(--bd-normal)] text-[var(--text-3)] hover:text-violet-200 hover:border-violet-400/35 hover:bg-violet-500/15 flex items-center justify-center transition-colors"
                        aria-label="Edit draft"
                        title="Edit draft"
                      >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={1.9}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M16.862 4.487a2.25 2.25 0 013.182 3.182L9.75 17.963l-3.9.9.9-3.9L16.862 4.487z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M15.75 5.625l2.625 2.625M5.625 20.25h12.75"
                            />
                          </svg>
                      </Link>
                      <button
                        type="button"
                        disabled={deletingId === String(post.id)}
                        onClick={() => setDeleteTarget(post)}
                        className="w-8 h-8 rounded-lg border border-red-500/35 text-red-300 hover:bg-red-500/15 flex items-center justify-center transition-colors disabled:opacity-60"
                        aria-label="Delete draft"
                        title="Delete draft"
                      >
                        {deletingId === String(post.id) ? (
                          <svg
                            className="w-4 h-4 animate-spin"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="3"
                            />
                            <path
                              className="opacity-90"
                              d="M22 12a10 10 0 00-10-10"
                              stroke="currentColor"
                              strokeWidth="3"
                              strokeLinecap="round"
                            />
                          </svg>
                        ) : (
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={1.9}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M4.5 7.5h15M9 7.5V6a1.5 1.5 0 011.5-1.5h3A1.5 1.5 0 0115 6v1.5m-8.25 0l.75 10.125A1.5 1.5 0 009 19.125h6a1.5 1.5 0 001.496-1.5L17.25 7.5M10.5 10.5v5.25m3-5.25v5.25"
                            />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {deleteTarget && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setDeleteTarget(null)}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-5 shadow-2xl">
            <h3 className="text-lg font-semibold text-[var(--text-1)]">
              Delete draft?
            </h3>
            <p className="mt-2 text-sm text-[var(--text-3)]">
              This action cannot be undone.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-lg border border-[var(--bd-normal)] text-sm text-[var(--text-2)] hover:bg-[var(--bg-soft)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-sm font-semibold text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

