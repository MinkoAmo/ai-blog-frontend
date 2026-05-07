import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useLang } from "../../context/LanguageContext";
import {
  assignAdminUserRole,
  getAdminRoles,
  getAdminUsers,
  lockAdminUser,
  removeAdminUserRole,
  unlockAdminUser,
} from "../../services/adminService";

function normalizeRoleName(roleName) {
  return String(roleName || "")
    .replace(/^ROLE_/i, "")
    .toUpperCase()
    .trim();
}

export default function AdminUsersApiPage() {
  const { accessToken, user: authUser } = useAuth();
  const { t } = useLang();

  const [loading, setLoading] = useState(true);
  const [savingUserId, setSavingUserId] = useState("");
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [roleFilterOpen, setRoleFilterOpen] = useState(false);
  const [roleAssignOpenUserId, setRoleAssignOpenUserId] = useState("");
  const [roleRemoveOpenUserId, setRoleRemoveOpenUserId] = useState("");
  const [error, setError] = useState("");
  const [confirmDialog, setConfirmDialog] = useState(null);

  const roleFilterRef = useRef(null);
  const roleAssignMenuRef = useRef(null);
  const roleRemoveMenuRef = useRef(null);

  const roleByName = useMemo(() => {
    const map = new Map();
    roles.forEach((r) => map.set(normalizeRoleName(r.name), r));
    return map;
  }, [roles]);

  async function loadData() {
    if (!accessToken) return;
    setLoading(true);
    setError("");

    const [usersRes, rolesRes] = await Promise.allSettled([
      getAdminUsers(accessToken),
      getAdminRoles(accessToken),
    ]);

    if (usersRes.status === "fulfilled") setUsers(usersRes.value || []);
    else setError(usersRes.reason?.message || t("adminUsers.errors.fetchUsers"));

    if (rolesRes.status === "fulfilled") setRoles(rolesRes.value || []);
    else if (!error) setError(rolesRes.reason?.message || t("adminUsers.errors.fetchRoles"));

    setLoading(false);
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  useEffect(() => {
    function onPointerDown(event) {
      if (roleFilterOpen && roleFilterRef.current && !roleFilterRef.current.contains(event.target)) {
        setRoleFilterOpen(false);
      }

      if (
        roleAssignOpenUserId &&
        roleAssignMenuRef.current &&
        !roleAssignMenuRef.current.contains(event.target)
      ) {
        setRoleAssignOpenUserId("");
      }
      if (
        roleRemoveOpenUserId &&
        roleRemoveMenuRef.current &&
        !roleRemoveMenuRef.current.contains(event.target)
      ) {
        setRoleRemoveOpenUserId("");
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [roleFilterOpen, roleAssignOpenUserId, roleRemoveOpenUserId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const matchedQuery =
        !q ||
        String(u.username || "").toLowerCase().includes(q) ||
        String(u.email || "").toLowerCase().includes(q);
      if (!matchedQuery) return false;

      if (roleFilter === "all") return true;
      const currentRoles = Array.isArray(u.roles) ? u.roles : [];
      return currentRoles.some((r) => normalizeRoleName(r) === roleFilter);
    });
  }, [users, query, roleFilter]);

  async function handleChangeRole(userItem, nextRoleName) {
    if (!accessToken || !nextRoleName) return;
    setSavingUserId(userItem.id);
    setError("");
    try {
      const existingRoleNames = Array.isArray(userItem.roles) ? userItem.roles : [];
      const nextNormalized = normalizeRoleName(nextRoleName);
      const nextRole = roleByName.get(nextNormalized);
      if (!nextRole) throw new Error(t("adminUsers.errors.roleNotFound"));

      const hasTarget = existingRoleNames.some((r) => normalizeRoleName(r) === nextNormalized);
      if (!hasTarget) {
        await assignAdminUserRole(accessToken, userItem.id, nextRole.id);
      }
      await loadData();
    } catch (e) {
      setError(e?.message || t("adminUsers.errors.updateRole"));
    } finally {
      setSavingUserId("");
    }
  }

  const myId = authUser?.id;
  async function runConfirmed(action) {
    if (!action) return;
    try {
      await action();
    } finally {
      setConfirmDialog(null);
    }
  }

  const roleFilterLabel =
    roleFilter === "all"
      ? t("adminUsers.filters.allRoles")
      : roles.find((r) => normalizeRoleName(r.name) === roleFilter)?.name || roleFilter;

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-xs px-3 py-2">
          {error}
        </div>
      )}

      <div className="flex items-center gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("adminUsers.filters.searchPlaceholder")}
          className="w-full max-w-sm px-3 py-2 rounded-xl text-sm bg-[var(--bg-card)] border border-[var(--bd-input)] text-[var(--text-1)] outline-none"
        />

        <div ref={roleFilterRef} className="relative min-w-[180px]">
          <button
            onClick={() => setRoleFilterOpen((v) => !v)}
            className="w-full px-3 py-2 rounded-xl text-sm bg-[var(--bg-card)] border border-[var(--bd-input)] text-[var(--text-2)] outline-none flex items-center justify-between"
          >
            <span>{roleFilterLabel}</span>
            <svg viewBox="0 0 20 20" className="h-4 w-4 text-[var(--text-5)]" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="m5 7 5 6 5-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {roleFilterOpen && (
            <div className="absolute z-50 mt-1 w-full rounded-xl border border-[var(--bd-normal)] bg-[#111426] shadow-[0_12px_28px_rgba(0,0,0,0.55)] overflow-hidden">
              <button
                onClick={() => {
                  setRoleFilter("all");
                  setRoleFilterOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-sm ${
                  roleFilter === "all"
                    ? "bg-violet-500/25 text-violet-300"
                    : "bg-[#111426] text-[var(--text-3)] hover:bg-[#1a1f38]"
                }`}
              >
                {t("adminUsers.filters.allRoles")}
              </button>

              {roles.map((r) => {
                const normalized = normalizeRoleName(r.name);
                const active = roleFilter === normalized;
                return (
                  <button
                    key={r.id}
                    onClick={() => {
                      setRoleFilter(normalized);
                      setRoleFilterOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-sm ${
                      active
                        ? "bg-violet-500/25 text-violet-300"
                        : "bg-[#111426] text-[var(--text-3)] hover:bg-[#1a1f38]"
                    }`}
                  >
                    {r.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <span className="text-xs text-[var(--text-5)]">
          {t("adminUsers.states.usersCount").replace("{count}", String(filtered.length))}
        </span>
      </div>

      <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--bd-subtle)]">
                <th className="px-4 py-3 text-left text-[11px] text-[var(--text-5)] uppercase">{t("adminUsers.table.username")}</th>
                <th className="px-4 py-3 text-left text-[11px] text-[var(--text-5)] uppercase">{t("adminUsers.table.email")}</th>
                <th className="px-4 py-3 text-left text-[11px] text-[var(--text-5)] uppercase">{t("adminUsers.table.roles")}</th>
                <th className="px-4 py-3 text-left text-[11px] text-[var(--text-5)] uppercase">{t("adminUsers.table.status")}</th>
                <th className="px-4 py-3 text-right text-[11px] text-[var(--text-5)] uppercase">{t("adminUsers.table.changeRole")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--bd-subtle)]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[var(--text-5)]">
                    {t("adminUsers.states.loading")}
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[var(--text-5)]">
                    {t("adminUsers.states.empty")}
                  </td>
                </tr>
              ) : (
                filtered.map((u) => {
                  const currentRoles = Array.isArray(u.roles) ? u.roles : [];
                  const initials = String(u.username || "U").slice(0, 2).toUpperCase();
                  const isAssignOpen = roleAssignOpenUserId === u.id;
                  const isRemoveOpen = roleRemoveOpenUserId === u.id;
                  return (
                    <tr key={u.id}>
                      <td className="px-4 py-3 text-[var(--text-2)]">
                        <div className="flex items-center gap-2">
                          {u.avatarUrl ? (
                            <img
                              src={u.avatarUrl}
                              alt={u.username}
                              className="w-8 h-8 rounded-full object-cover border border-[var(--bd-normal)]"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-600 to-indigo-700 text-white text-[10px] font-bold flex items-center justify-center">
                              {initials}
                            </div>
                          )}
                          <span>
                            {u.username} {u.id === myId ? <span className="text-violet-300 text-xs">({t("adminUsers.labels.you")})</span> : null}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-[var(--text-4)]">{u.email}</td>

                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {currentRoles.length > 0 ? (
                            currentRoles.map((r) => (
                              <span
                                key={`${u.id}-${r}`}
                                className="px-2 py-0.5 rounded-full text-[11px] border border-violet-500/30 bg-violet-500/10 text-violet-300"
                              >
                                {r}
                              </span>
                            ))
                          ) : (
                            <span className="text-[var(--text-5)] text-xs">-</span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        {u.locked ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] border border-red-500/35 bg-red-500/10 text-red-300">
                            {t("adminUsers.labels.locked")}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[11px] border border-emerald-500/35 bg-emerald-500/10 text-emerald-300">
                            {t("adminUsers.labels.active")}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <div
                            ref={isAssignOpen ? roleAssignMenuRef : null}
                            className="inline-block relative text-left"
                          >
                            <button
                              onClick={() => {
                                setRoleAssignOpenUserId((prev) => (prev === u.id ? "" : u.id));
                                setRoleRemoveOpenUserId("");
                              }}
                              disabled={savingUserId === u.id}
                              title={t("adminUsers.actions.addRole")}
                              aria-label={t("adminUsers.actions.addRole")}
                              className="h-8 w-8 rounded-lg text-xs bg-[var(--bg-page)] border border-[var(--bd-normal)] text-[var(--text-2)] outline-none inline-flex items-center justify-center disabled:opacity-60"
                            >
                              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                                <path d="M12 5v14M5 12h14" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </button>

                            {isAssignOpen && (
                              <div className="absolute right-0 mt-1 min-w-[140px] z-50 rounded-xl border border-[var(--bd-normal)] bg-[#111426] shadow-[0_12px_28px_rgba(0,0,0,0.55)] overflow-hidden">
                                {roles.map((r) => {
                                  const normalized = normalizeRoleName(r.name);
                                  return (
                                    <button
                                      key={r.id}
                                      onClick={async () => {
                                        setRoleAssignOpenUserId("");
                                        setConfirmDialog({
                                          title: "Xác nhận",
                                          message: `Thêm quyền "${r.name}" cho "${u.username}"?`,
                                          action: async () => {
                                            await handleChangeRole(u, normalized);
                                          },
                                        });
                                      }}
                                      className="w-full px-3 py-2 text-left text-xs bg-[#111426] text-[var(--text-3)] hover:bg-[#1a1f38]"
                                    >
                                      {r.name}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <div
                            ref={isRemoveOpen ? roleRemoveMenuRef : null}
                            className="inline-block relative text-left"
                          >
                            <button
                              onClick={() => {
                                if (!currentRoles.length) return;
                                setRoleRemoveOpenUserId((prev) => (prev === u.id ? "" : u.id));
                                setRoleAssignOpenUserId("");
                              }}
                              disabled={savingUserId === u.id || currentRoles.length === 0}
                              title={t("adminUsers.actions.removeLatestRole")}
                              aria-label={t("adminUsers.actions.removeLatestRole")}
                              className="h-8 w-8 rounded-lg border border-red-500/30 text-red-300 disabled:opacity-50 inline-flex items-center justify-center"
                            >
                              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                                <path d="M4 7h16" strokeLinecap="round" />
                                <path d="M10 11v6M14 11v6" strokeLinecap="round" />
                                <path d="M7 7l1 12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2l1-12" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" strokeLinecap="round" />
                              </svg>
                            </button>

                            {isRemoveOpen && (
                              <div className="absolute right-0 mt-1 min-w-[140px] z-50 rounded-xl border border-[var(--bd-normal)] bg-[#111426] shadow-[0_12px_28px_rgba(0,0,0,0.55)] overflow-hidden">
                                {currentRoles.map((roleName) => {
                                  const mapped = roleByName.get(normalizeRoleName(roleName));
                                  const disabledRole = !mapped;
                                  return (
                                    <button
                                      key={`${u.id}-remove-${roleName}`}
                                      disabled={disabledRole}
                                      onClick={async () => {
                                        if (!accessToken || !mapped) return;
                                        setRoleRemoveOpenUserId("");
                                        setConfirmDialog({
                                          title: "Xác nhận",
                                          message: `Gỡ quyền "${roleName}" khỏi "${u.username}"?`,
                                          action: async () => {
                                            setSavingUserId(u.id);
                                            try {
                                              await removeAdminUserRole(accessToken, u.id, mapped.id);
                                              await loadData();
                                            } catch (e) {
                                              setError(e?.message || t("adminUsers.errors.removeRole"));
                                            } finally {
                                              setSavingUserId("");
                                            }
                                          },
                                        });
                                      }}
                                      className="w-full px-3 py-2 text-left text-xs bg-[#111426] text-red-300 hover:bg-[#1a1f38] disabled:text-[var(--text-5)]"
                                    >
                                      {roleName}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <button
                            onClick={async () => {
                              if (!accessToken) return;
                              setConfirmDialog({
                                title: "Xác nhận",
                                message: u.locked
                                  ? `Mở khóa tài khoản "${u.username}"?`
                                  : `Khóa tài khoản "${u.username}"?`,
                                action: async () => {
                                  setSavingUserId(u.id);
                                  try {
                                    if (u.locked) {
                                      await unlockAdminUser(accessToken, u.id);
                                    } else {
                                      await lockAdminUser(accessToken, u.id);
                                    }
                                    await loadData();
                                  } catch (e) {
                                    setError(
                                      e?.message ||
                                        (u.locked
                                          ? t("adminUsers.errors.unlockAccount")
                                          : t("adminUsers.errors.lockAccount")),
                                    );
                                  } finally {
                                    setSavingUserId("");
                                  }
                                },
                              });
                            }}
                            disabled={savingUserId === u.id || u.id === myId}
                            title={u.locked ? t("adminUsers.actions.unlock") : t("adminUsers.actions.lock")}
                            aria-label={u.locked ? t("adminUsers.actions.unlock") : t("adminUsers.actions.lock")}
                            className={`h-8 w-8 rounded-lg border disabled:opacity-50 inline-flex items-center justify-center ${
                              u.locked
                                ? "border-emerald-500/30 text-emerald-300"
                                : "border-amber-500/30 text-amber-300"
                            }`}
                          >
                            {u.locked ? (
                              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                                <rect x="4" y="11" width="16" height="9" rx="2" />
                                <path d="M8 11V8a4 4 0 0 1 7.6-1.7" strokeLinecap="round" />
                              </svg>
                            ) : (
                              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                                <rect x="4" y="11" width="16" height="9" rx="2" />
                                <path d="M8 11V8a4 4 0 1 1 8 0v3" strokeLinecap="round" />
                              </svg>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      {confirmDialog && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--bd-subtle)]">
              <p className="text-sm font-semibold text-[var(--text-1)]">{confirmDialog.title}</p>
            </div>
            <div className="px-4 py-4">
              <p className="text-sm text-[var(--text-3)]">{confirmDialog.message}</p>
            </div>
            <div className="px-4 py-3 border-t border-[var(--bd-subtle)] flex items-center justify-end gap-2">
              <button
                onClick={() => setConfirmDialog(null)}
                className="px-3 py-1.5 rounded-lg text-xs border border-[var(--bd-normal)] text-[var(--text-3)]"
              >
                Hủy
              </button>
              <button
                onClick={() => runConfirmed(confirmDialog.action)}
                className="px-3 py-1.5 rounded-lg text-xs border border-violet-500/40 text-violet-300"
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
