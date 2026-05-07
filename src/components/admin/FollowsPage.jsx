import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  deleteAdminFollowBookmark,
  deleteAdminFollowTag,
  deleteAdminFollowThread,
  deleteAdminFollowUser,
  getAdminFollowBookmarks,
  getAdminFollowSummary,
  getAdminFollowTags,
  getAdminFollowThreads,
  getAdminFollowUsers,
} from "../../services/adminService";
import { AccessDenied } from "./UsersPage";

const TABS = [
  { id: "bookmarks", label: "Bookmarks" },
  { id: "users", label: "User Follows" },
  { id: "tags", label: "Tag Follows" },
  { id: "threads", label: "Thread Follows" },
];

function getRows(payload) {
  if (!payload) return [];
  if (Array.isArray(payload.content)) return payload.content;
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.data)) return payload.data;
  return [];
}

function getTotalPages(payload) {
  if (!payload) return 1;
  const totalPages = Number(payload.totalPages ?? payload.pages ?? 1);
  return Number.isFinite(totalPages) && totalPages > 0 ? totalPages : 1;
}

export default function FollowsPage() {
  const { accessToken, user } = useAuth();
  const [tab, setTab] = useState("bookmarks");
  const [summary, setSummary] = useState(null);
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const canManage = useMemo(() => {
    if (!user) return false;
    const roles = user.roles || [];
    return roles.includes("ROLE_ADMIN") || roles.includes("ROLE_SUPER_ADMIN");
  }, [user]);

  const loadSummary = useCallback(async () => {
    if (!accessToken || !canManage) return;
    try {
      const data = await getAdminFollowSummary(accessToken);
      setSummary(data);
    } catch {
      setSummary(null);
    }
  }, [accessToken, canManage]);

  const loadRows = useCallback(async () => {
    if (!accessToken || !canManage) return;
    setLoading(true);
    setError("");
    try {
      let payload;
      if (tab === "bookmarks") {
        payload = await getAdminFollowBookmarks(accessToken, { page, size: 20 });
      } else if (tab === "users") {
        payload = await getAdminFollowUsers(accessToken, { page, size: 20 });
      } else if (tab === "tags") {
        payload = await getAdminFollowTags(accessToken, { page, size: 20 });
      } else {
        payload = await getAdminFollowThreads(accessToken, { page, size: 20 });
      }
      setRows(getRows(payload));
      setTotalPages(getTotalPages(payload));
    } catch (e) {
      setRows([]);
      setTotalPages(1);
      setError(e?.message || "Failed to load follow data.");
    } finally {
      setLoading(false);
    }
  }, [accessToken, canManage, page, tab]);

  useEffect(() => {
    setPage(0);
  }, [tab]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  async function handleDelete(row) {
    if (!accessToken || deleting) return;
    const ok = window.confirm("Delete this follow relation?");
    if (!ok) return;
    setDeleting(true);
    setError("");
    try {
      if (tab === "bookmarks") {
        await deleteAdminFollowBookmark(accessToken, row.userId, row.postId);
      } else if (tab === "users") {
        await deleteAdminFollowUser(accessToken, row.followerId, row.followedUserId);
      } else if (tab === "tags") {
        await deleteAdminFollowTag(accessToken, row.userId, row.tagId);
      } else {
        await deleteAdminFollowThread(accessToken, row.userId, row.threadId);
      }
      await Promise.all([loadRows(), loadSummary()]);
    } catch (e) {
      setError(e?.message || "Delete failed.");
    } finally {
      setDeleting(false);
    }
  }

  function renderHeaders() {
    if (tab === "bookmarks") return ["User", "Post", "Created", "Action"];
    if (tab === "users") return ["Follower", "Following", "Created", "Action"];
    if (tab === "tags") return ["User", "Tag", "Created", "Action"];
    return ["User", "Thread", "Created", "Action"];
  }

  function renderCells(row) {
    if (tab === "bookmarks") {
      return [row.username || row.userId, row.postTitle || row.postId, row.createdAt || "-"];
    }
    if (tab === "users") {
      return [row.followerUsername || row.followerId, row.followedUsername || row.followedUserId, row.createdAt || "-"];
    }
    if (tab === "tags") {
      return [row.username || row.userId, row.tagName || row.tagId, row.createdAt || "-"];
    }
    return [row.username || row.userId, row.threadTitle || row.threadId, row.createdAt || "-"];
  }

  if (!canManage) {
    return <AccessDenied message="Only admins can manage follow data." />;
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-3">
          <p className="text-[11px] text-[var(--text-5)]">Bookmarks</p>
          <p className="text-lg font-bold text-[var(--text-1)]">{summary?.bookmarks ?? 0}</p>
        </div>
        <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-3">
          <p className="text-[11px] text-[var(--text-5)]">User follows</p>
          <p className="text-lg font-bold text-[var(--text-1)]">{summary?.userFollows ?? 0}</p>
        </div>
        <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-3">
          <p className="text-[11px] text-[var(--text-5)]">Tag follows</p>
          <p className="text-lg font-bold text-[var(--text-1)]">{summary?.tagFollows ?? 0}</p>
        </div>
        <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-3">
          <p className="text-[11px] text-[var(--text-5)]">Thread follows</p>
          <p className="text-lg font-bold text-[var(--text-1)]">{summary?.threadFollows ?? 0}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              tab === item.id
                ? "bg-violet-500/20 text-violet-300 border-violet-500/30"
                : "bg-[var(--bg-card)] text-[var(--text-3)] border-[var(--bd-normal)] hover:bg-[var(--bg-card-hover)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-xs px-3 py-2">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--bd-subtle)] text-left">
                {renderHeaders().map((header) => (
                  <th key={header} className="px-4 py-3 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--bd-subtle)]">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-[var(--text-5)]">
                    Loading...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-[var(--text-5)]">
                    No data
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => {
                  const cells = renderCells(row);
                  return (
                    <tr key={`${idx}-${cells[0]}-${cells[1]}`} className="hover:bg-[var(--bg-card-hover)]">
                      <td className="px-4 py-3 text-[var(--text-2)]">{cells[0]}</td>
                      <td className="px-4 py-3 text-[var(--text-2)]">{cells[1]}</td>
                      <td className="px-4 py-3 text-[var(--text-4)] text-xs">{cells[2]}</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleDelete(row)}
                          disabled={deleting}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-red-500/35 text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={page <= 0 || loading}
          className="px-3 py-1.5 rounded-lg text-xs border border-[var(--bd-normal)] text-[var(--text-3)] disabled:opacity-50"
        >
          Prev
        </button>
        <span className="text-xs text-[var(--text-5)]">
          Page {page + 1} / {totalPages}
        </span>
        <button
          onClick={() => setPage((p) => (p + 1 < totalPages ? p + 1 : p))}
          disabled={page + 1 >= totalPages || loading}
          className="px-3 py-1.5 rounded-lg text-xs border border-[var(--bd-normal)] text-[var(--text-3)] disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}
