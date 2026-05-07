import { useState } from "react";
import { useRBAC } from "../../context/RBACContext";
import { PERMISSIONS, BUILT_IN_ROLES, hasPermission } from "../../utils/rbac";
import { AccessDenied } from "./UsersPage";

// ─────────────────────────────────────────────────────────────────────────────
// User count footer per role card
// ─────────────────────────────────────────────────────────────────────────────
function RoleUsersFooter({ roleKey }) {
  const { users } = useRBAC();
  const members = users.filter((u) => u.role === roleKey);
  return (
    <div className="px-5 py-3 border-t border-[var(--bd-subtle)] flex items-center justify-between">
      <p className="text-[11px] text-[var(--text-5)]">
        {members.length} user{members.length !== 1 ? "s" : ""} with this role
      </p>
      <div className="flex -space-x-2">
        {members.slice(0, 4).map((u) => (
          <div
            key={u.id}
            title={u.name}
            className={`w-6 h-6 rounded-full bg-gradient-to-br ${u.gradient} border-2 border-[var(--bg-card)] flex items-center justify-center text-[8px] font-bold text-white`}
          >
            {u.initials}
          </div>
        ))}
        {members.length > 4 && (
          <div className="w-6 h-6 rounded-full bg-[var(--bg-card-hover)] border-2 border-[var(--bg-card)] flex items-center justify-center text-[8px] font-semibold text-[var(--text-4)]">
            +{members.length - 4}
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Permission row with checkbox
// ─────────────────────────────────────────────────────────────────────────────
function PermissionRow({ permKey, permMeta, checked, disabled, onChange }) {
  return (
    <label
      className={`flex items-start gap-2.5 rounded-xl p-2 transition-colors select-none ${
        disabled
          ? "opacity-60 cursor-not-allowed"
          : "cursor-pointer hover:bg-[var(--bg-card-hover)]"
      }`}
    >
      <div className="mt-0.5 flex-shrink-0">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={onChange}
          className="w-3.5 h-3.5 rounded accent-violet-500 cursor-pointer disabled:cursor-not-allowed"
        />
      </div>
      <div className="min-w-0">
        <p
          className={`text-xs font-medium leading-tight transition-colors ${checked ? "text-[var(--text-1)]" : "text-[var(--text-4)]"}`}
        >
          {permMeta.label}
        </p>
        <p className="text-[10px] text-[var(--text-5)] leading-snug mt-0.5">
          {permMeta.description}
        </p>
      </div>
    </label>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────
// Preset color palette for the "Add New Role" form
const PRESET_COLORS = [
  "#3b82f6",
  "#2dd4bf",
  "#a78bfa",
  "#f59e0b",
  "#f43f5e",
  "#10b981",
  "#f97316",
  "#ec4899",
];

function toRoleKey(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
}

// Returns inline badge style for custom roles (no Tailwind badgeClass)
function customBadgeStyle(color) {
  return { color, borderColor: color + "60", backgroundColor: color + "22" };
}

export default function RolesPage() {
  const {
    currentUser,
    users,
    rolePermissions,
    togglePermission,
    roles,
    addRole,
    deleteRole,
  } = useRBAC();

  // Only super_admin with full_access may edit permissions
  const canEdit = hasPermission(
    currentUser.role,
    "full_access",
    rolePermissions,
  );

  // Add-role form state
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    color: PRESET_COLORS[0],
    description: "",
    isAdmin: false,
  });
  const [formError, setFormError] = useState("");

  // Delete error (shown inline)
  const [deleteMsg, setDeleteMsg] = useState(null); // { key, msg }

  const derivedKey = toRoleKey(formData.name);
  const keyConflict = !!roles[derivedKey];

  function handleAddRole() {
    if (!derivedKey) {
      setFormError("Role name is required.");
      return;
    }
    if (keyConflict) {
      setFormError(`Key "${derivedKey}" already exists.`);
      return;
    }
    addRole(derivedKey, {
      label: formData.name.trim(),
      color: formData.color,
      isAdmin: formData.isAdmin,
      description: formData.description.trim() || "Custom role",
    });
    setFormData({
      name: "",
      color: PRESET_COLORS[0],
      description: "",
      isAdmin: false,
    });
    setFormError("");
    setShowForm(false);
  }

  function handleDeleteRole(key) {
    const count = users.filter((u) => u.role === key).length;
    if (count > 0) {
      setDeleteMsg({
        key,
        msg: `Cannot delete: ${count} user${count > 1 ? "s" : ""} still have this role.`,
      });
      return;
    }
    deleteRole(key);
    if (deleteMsg?.key === key) setDeleteMsg(null);
  }

  // Viewing is allowed for any admin-level user
  if (!hasPermission(currentUser.role, "manage_users", rolePermissions)) {
    return (
      <AccessDenied message="You need at least Admin privileges to view the Roles & Permissions page." />
    );
  }

  const permissionGroups = [
    ...new Set(Object.values(PERMISSIONS).map((p) => p.group)),
  ];

  return (
    <div className="space-y-6">
      {/* Info / warning banner */}
      <div
        className={`flex items-start gap-3 rounded-2xl border p-4 ${
          canEdit
            ? "border-[var(--bd-normal)] bg-[var(--bg-card)]"
            : "border-amber-500/25 bg-amber-500/5"
        }`}
      >
        {canEdit ? (
          <svg
            className="w-5 h-5 text-[var(--text-4)] flex-shrink-0 mt-0.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        ) : (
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
        )}
        <div className="flex-1 min-w-0">
          <p
            className={`text-sm font-semibold ${canEdit ? "text-[var(--text-2)]" : "text-amber-300"}`}
          >
            {canEdit ? "Role-Based Access Control" : "Read-only view"}
          </p>
          <p
            className={`text-xs mt-0.5 leading-relaxed ${canEdit ? "text-[var(--text-4)]" : "text-amber-400/80"}`}
          >
            {canEdit
              ? "Toggle checkboxes to grant or revoke permissions. Create custom roles or delete unused ones."
              : "You need Super Admin access with 'full_access' permission to edit roles. Switch users in the sidebar to test."}
          </p>
        </div>
        {canEdit && (
          <button
            onClick={() => {
              setShowForm((v) => !v);
              setFormError("");
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-violet-500/15 text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 transition-colors flex-shrink-0"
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
                d={showForm ? "M6 18L18 6M6 6l12 12" : "M12 4v16m8-8H4"}
              />
            </svg>
            {showForm ? "Cancel" : "New Role"}
          </button>
        )}
      </div>

      {/* ── Create New Role form ── */}
      {showForm && (
        <div className="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-5 space-y-4">
          <h3 className="text-sm font-bold text-violet-300">Create New Role</h3>

          {/* Name + key preview */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-4)] mb-1">
                Role Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, name: e.target.value }));
                  setFormError("");
                }}
                placeholder="e.g. Moderator"
                className="w-full px-3 py-2 rounded-xl text-sm bg-[var(--bg-page)] border border-[var(--bd-input)] text-[var(--text-1)] placeholder:text-[var(--text-5)] outline-none focus:border-violet-500/60 transition-colors"
              />
              {derivedKey && (
                <p
                  className={`text-[10px] mt-1 ${keyConflict ? "text-red-400" : "text-[var(--text-5)]"}`}
                >
                  Key: <code className="font-mono">{derivedKey}</code>
                  {keyConflict ? " — already exists" : ""}
                </p>
              )}
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-4)] mb-1">
                Description
              </label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Short description of this role"
                className="w-full px-3 py-2 rounded-xl text-sm bg-[var(--bg-page)] border border-[var(--bd-input)] text-[var(--text-1)] placeholder:text-[var(--text-5)] outline-none focus:border-violet-500/60 transition-colors"
              />
            </div>
          </div>

          {/* Color + admin toggle */}
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-4)] mb-2">
                Badge Color
              </label>
              <div className="flex gap-2">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setFormData((p) => ({ ...p, color: c }))}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${formData.color === c ? "scale-125 border-white/80" : "border-transparent hover:scale-110"}`}
                    style={{ background: c }}
                    title={c}
                  />
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <div
                onClick={() =>
                  setFormData((p) => ({ ...p, isAdmin: !p.isAdmin }))
                }
                className={`relative w-8 h-4 rounded-full transition-colors border ${formData.isAdmin ? "bg-violet-500 border-violet-400" : "bg-[var(--bg-card-hover)] border-[var(--bd-normal)]"}`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform ${formData.isAdmin ? "translate-x-4" : ""}`}
                />
              </div>
              <span className="text-xs text-[var(--text-3)]">
                Admin panel access
              </span>
            </label>
          </div>

          {/* Preview badge */}
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-[var(--text-5)]">Preview:</span>
            <span
              className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border"
              style={customBadgeStyle(formData.color)}
            >
              {formData.name || "Role Name"}
            </span>
          </div>

          {formError && <p className="text-xs text-red-400">{formError}</p>}

          <div className="flex gap-2 pt-1">
            <button
              onClick={handleAddRole}
              disabled={!formData.name.trim() || keyConflict}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-violet-600 text-white hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Create Role
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setFormError("");
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-card-hover)] text-[var(--text-3)] border border-[var(--bd-normal)] hover:bg-[var(--bg-card)] transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Delete error toast */}
      {deleteMsg && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-500/25 bg-red-500/5 px-4 py-3">
          <svg
            className="w-4 h-4 text-red-400 flex-shrink-0"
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
          <p className="text-xs text-red-300 flex-1">{deleteMsg.msg}</p>
          <button
            onClick={() => setDeleteMsg(null)}
            className="text-[var(--text-5)] hover:text-[var(--text-3)]"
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Role cards — responsive grid */}
      <div className="grid md:grid-cols-3 gap-5">
        {Object.entries(roles).map(([roleKey, roleMeta]) => {
          const rolePerms = rolePermissions[roleKey] ?? [];
          const totalPerms = Object.keys(PERMISSIONS).length;
          const isBuiltIn = BUILT_IN_ROLES.has(roleKey);

          return (
            <div
              key={roleKey}
              className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] flex flex-col overflow-hidden"
            >
              {/* Card header */}
              <div className="px-5 py-4 border-b border-[var(--bd-subtle)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ background: roleMeta.color }}
                  />
                  {roleMeta.badgeClass ? (
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${roleMeta.badgeClass}`}
                    >
                      {roleMeta.label}
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border"
                      style={customBadgeStyle(roleMeta.color)}
                    >
                      {roleMeta.label}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {/* Counter pill */}
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                      rolePerms.length === totalPerms
                        ? "bg-violet-500/15 text-violet-300 border-violet-500/25"
                        : "bg-[var(--bg-card-hover)] text-[var(--text-5)] border-[var(--bd-subtle)]"
                    }`}
                  >
                    {rolePerms.length}/{totalPerms}
                  </span>
                  {/* Delete button — only for custom (non‑built‑in) roles */}
                  {!isBuiltIn && canEdit && (
                    <button
                      onClick={() => handleDeleteRole(roleKey)}
                      className="p-1 rounded-lg text-[var(--text-5)] hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title={`Delete "${roleMeta.label}" role`}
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
                    </button>
                  )}
                </div>
              </div>

              {/* Description */}
              <p className="px-5 py-2.5 text-[11px] text-[var(--text-4)] border-b border-[var(--bd-subtle)]">
                {roleMeta.description}
              </p>

              {/* Permission groups */}
              <div className="px-4 py-4 flex-1 space-y-5">
                {permissionGroups.map((group) => (
                  <div key={group}>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-[var(--text-5)] mb-1.5 px-2">
                      {group}
                    </p>
                    <div className="space-y-0.5">
                      {Object.entries(PERMISSIONS)
                        .filter(([, pm]) => pm.group === group)
                        .map(([permKey, permMeta]) => (
                          <PermissionRow
                            key={permKey}
                            permKey={permKey}
                            permMeta={permMeta}
                            checked={rolePerms.includes(permKey)}
                            disabled={!canEdit}
                            onChange={() => togglePermission(roleKey, permKey)}
                          />
                        ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Footer: user avatars */}
              <RoleUsersFooter roleKey={roleKey} />
            </div>
          );
        })}
      </div>

      {/* Summary table */}
      <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--bd-subtle)]">
          <h2 className="text-sm font-bold text-[var(--text-1)]">
            Permission Matrix
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--bd-subtle)]">
                <th className="px-5 py-3 text-left text-[11px] font-bold text-[var(--text-5)] uppercase tracking-wider">
                  Permission
                </th>
                {Object.entries(roles).map(([key, role]) => (
                  <th key={key} className="px-4 py-3 text-center">
                    {role.badgeClass ? (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${role.badgeClass}`}
                      >
                        {role.label}
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border"
                        style={customBadgeStyle(role.color)}
                      >
                        {role.label}
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--bd-subtle)]">
              {Object.entries(PERMISSIONS).map(([permKey, permMeta]) => (
                <tr
                  key={permKey}
                  className="hover:bg-[var(--bg-card-hover)] transition-colors"
                >
                  <td className="px-5 py-2.5">
                    <p className="font-medium text-[var(--text-2)] text-[12px]">
                      {permMeta.label}
                    </p>
                    <p className="text-[10px] text-[var(--text-5)]">
                      {permMeta.description}
                    </p>
                  </td>
                  {Object.keys(roles).map((roleKey) => {
                    const has = (rolePermissions[roleKey] ?? []).includes(
                      permKey,
                    );
                    return (
                      <td key={roleKey} className="px-4 py-2.5 text-center">
                        {has ? (
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400">
                            <svg
                              className="w-3 h-3"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={3}
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--bg-card-hover)] border border-[var(--bd-subtle)] text-[var(--text-5)]">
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
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
