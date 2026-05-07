import { useState } from "react";
import { useRBAC } from "../../context/RBACContext";
import { hasPermission } from "../../utils/rbac";

// ─────────────────────────────────────────────────────────────────────────────
// Shared: Access Denied
// ─────────────────────────────────────────────────────────────────────────────
export function AccessDenied({
  message = "You don't have permission to access this section.",
}) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-5">
      <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/25 flex items-center justify-center">
        <svg
          className="w-8 h-8 text-red-400"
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
      <div className="text-center">
        <h2 className="text-lg font-bold text-[var(--text-1)] mb-1">
          Access Denied
        </h2>
        <p className="text-sm text-[var(--text-4)] max-w-[340px] leading-relaxed">
          {message}
        </p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Confirm modal
// ─────────────────────────────────────────────────────────────────────────────
function ConfirmModal({ user, newRole, onConfirm, onCancel }) {
  const { roles } = useRBAC();
  const roleMeta = roles[newRole];
  const fromMeta = roles[user.role];

  function badgeStyle(meta) {
    if (!meta) return {};
    if (meta.badgeClass) return {};
    return {
      color: meta.color,
      borderColor: meta.color + "60",
      backgroundColor: meta.color + "22",
    };
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-[var(--bg-card)] border border-[var(--bd-normal)] rounded-2xl p-6 w-[380px] shadow-2xl">
        <h3 className="text-base font-bold text-[var(--text-1)] mb-3">
          Confirm Role Change
        </h3>

        <div className="flex items-start gap-3 rounded-xl border border-[var(--bd-subtle)] bg-[var(--bg-page)] p-3.5 mb-5">
          <div
            className={`w-10 h-10 rounded-full bg-gradient-to-br ${user.gradient} flex-shrink-0 flex items-center justify-center text-[12px] font-bold text-white`}
          >
            {user.initials}
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-1)]">
              {user.name}
            </p>
            <p className="text-xs text-[var(--text-4)]">{user.email}</p>
            <div className="flex items-center gap-1.5 mt-1.5">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${fromMeta?.badgeClass ?? ""}`}
                style={badgeStyle(fromMeta)}
              >
                {fromMeta?.label ?? user.role}
              </span>
              <svg
                className="w-3 h-3 text-[var(--text-5)]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 5l7 7-7 7"
                />
              </svg>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${roleMeta?.badgeClass ?? ""}`}
                style={badgeStyle(roleMeta)}
              >
                {roleMeta?.label ?? newRole}
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs text-[var(--text-4)] mb-5 leading-relaxed">
          This will immediately update the user's permissions. They will gain or
          lose access based on the new role's permission set.
        </p>

        <div className="flex items-center justify-end gap-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-sm bg-[var(--bg-card-hover)] border border-[var(--bd-normal)] text-[var(--text-3)] hover:text-[var(--text-1)] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl text-sm bg-violet-500/20 border border-violet-500/30 text-violet-300 hover:bg-violet-500/30 font-semibold transition-colors"
          >
            Confirm Change
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────
export default function UsersPage() {
  const { currentUser, users, updateUserRole, rolePermissions, roles } =
    useRBAC();
  const [pendingChange, setPendingChange] = useState(null); // { user, newRole }
  const [search, setSearch] = useState("");

  // Only users with manage_users permission can access this page
  if (!hasPermission(currentUser.role, "manage_users", rolePermissions)) {
    return (
      <AccessDenied message="Only Super Admins with the 'manage_users' permission can access this section. Switch to a Super Admin account in the sidebar demo switcher." />
    );
  }

  const canAssign = hasPermission(
    currentUser.role,
    "assign_roles",
    rolePermissions,
  );

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()),
  );

  function requestRoleChange(user, newRole) {
    if (user.role === newRole) return;
    setPendingChange({ user, newRole });
  }

  function confirmChange() {
    if (pendingChange) {
      updateUserRole(pendingChange.user.id, pendingChange.newRole);
      setPendingChange(null);
    }
  }

  return (
    <div className="space-y-5">
      {pendingChange && (
        <ConfirmModal
          user={pendingChange.user}
          newRole={pendingChange.newRole}
          onConfirm={confirmChange}
          onCancel={() => setPendingChange(null)}
        />
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-4)]">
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
          </span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users…"
            className="w-full pl-8 pr-4 py-2.5 rounded-xl text-sm bg-[var(--bg-card)] border border-[var(--bd-input)] text-[var(--text-1)] placeholder-[var(--text-4)] outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
          />
        </div>
        <span className="text-[12px] text-[var(--text-5)]">
          {filtered.length} users
        </span>

        {/* Current session badge */}
        <div className="flex items-center gap-2 ml-auto text-[11px] text-[var(--text-5)]">
          <span className="w-1.5 h-1.5 rounded-full bg-teal-400 inline-block" />
          Viewing as
          <span
            className={`px-2 py-0.5 rounded-full font-semibold border text-[10px] ${roles[currentUser.role]?.badgeClass ?? ""}`}
            style={
              !roles[currentUser.role]?.badgeClass && roles[currentUser.role]
                ? {
                    color: roles[currentUser.role].color,
                    borderColor: roles[currentUser.role].color + "60",
                    backgroundColor: roles[currentUser.role].color + "22",
                  }
                : undefined
            }
          >
            {roles[currentUser.role]?.label}
          </span>
        </div>
      </div>

      {/* Permission warning when assign_roles is missing */}
      {!canAssign && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/5 px-4 py-3">
          <svg
            className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5"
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
          <p className="text-xs text-amber-300 leading-relaxed">
            You can view users but cannot change roles — your account lacks the{" "}
            <code className="bg-amber-500/15 px-1 rounded">assign_roles</code>{" "}
            permission.
          </p>
        </div>
      )}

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
                  Permissions
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider text-right">
                  Change Role
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--bd-subtle)]">
              {filtered.map((u) => {
                const perms = rolePermissions[u.role] ?? [];
                const isMe = u.id === currentUser.id;
                return (
                  <tr
                    key={u.id}
                    className={`hover:bg-[var(--bg-card-hover)] transition-colors group ${isMe ? "bg-violet-500/4" : ""}`}
                  >
                    {/* User cell */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-full bg-gradient-to-br ${u.gradient} flex-shrink-0 flex items-center justify-center text-[11px] font-bold text-white`}
                        >
                          {u.initials}
                        </div>
                        <div>
                          <p className="font-semibold text-[var(--text-1)] text-[13px] leading-tight flex items-center gap-1.5">
                            {u.name}
                            {isMe && (
                              <span className="text-[9px] bg-violet-500/20 text-violet-300 border border-violet-500/25 px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wide">
                                you
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-[var(--text-5)] leading-tight">
                            {u.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Role badge */}
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${roles[u.role]?.badgeClass ?? (roles[u.role] ? "" : "bg-gray-500/15 text-gray-400 border-gray-500/25")}`}
                        style={
                          roles[u.role] && !roles[u.role].badgeClass
                            ? {
                                color: roles[u.role].color,
                                borderColor: roles[u.role].color + "60",
                                backgroundColor: roles[u.role].color + "22",
                              }
                            : undefined
                        }
                      >
                        {roles[u.role]?.label ?? u.role}
                      </span>
                    </td>

                    {/* Permissions preview */}
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-1 max-w-[230px]">
                        {perms.slice(0, 3).map((p) => (
                          <span
                            key={p}
                            className="text-[10px] px-1.5 py-0.5 rounded-md bg-[var(--bg-card-hover)] border border-[var(--bd-subtle)] text-[var(--text-4)]"
                          >
                            {p.replace(/_/g, " ")}
                          </span>
                        ))}
                        {perms.length > 3 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[var(--bg-card-hover)] border border-[var(--bd-subtle)] text-[var(--text-5)]">
                            +{perms.length - 3}
                          </span>
                        )}
                        {perms.length === 0 && (
                          <span className="text-[11px] text-[var(--text-5)] italic">
                            none
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          u.status === "active"
                            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/25"
                            : u.status === "banned"
                              ? "bg-red-500/15 text-red-400 border-red-500/25"
                              : "bg-amber-500/15 text-amber-400 border-amber-500/25"
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>

                    {/* Role dropdown */}
                    <td className="px-4 py-4">
                      <div className="flex justify-end">
                        {canAssign && !isMe ? (
                          <select
                            value={u.role}
                            onChange={(e) =>
                              requestRoleChange(u, e.target.value)
                            }
                            className="px-3 py-1.5 rounded-xl text-xs bg-[var(--bg-page)] border border-[var(--bd-normal)] text-[var(--text-2)] outline-none cursor-pointer hover:border-violet-500/50 focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
                          >
                            {Object.entries(roles).map(([key, val]) => (
                              <option key={key} value={key}>
                                {val.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-[11px] text-[var(--text-5)] italic pr-1">
                            {isMe ? "— (you)" : "No permission"}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-sm text-[var(--text-5)]"
                  >
                    No users match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role legend */}
      <div className="flex flex-wrap gap-x-6 gap-y-2 px-1 pt-1">
        {Object.entries(roles).map(([key, role]) => (
          <div key={key} className="flex items-center gap-2">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${role.badgeClass ?? ""}`}
              style={
                !role.badgeClass
                  ? {
                      color: role.color,
                      borderColor: role.color + "60",
                      backgroundColor: role.color + "22",
                    }
                  : undefined
              }
            >
              {role.label}
            </span>
            <span className="text-[11px] text-[var(--text-5)]">
              {role.description}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
