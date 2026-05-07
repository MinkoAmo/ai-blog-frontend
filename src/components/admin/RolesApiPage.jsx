import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../../context/AuthContext";
import {
  assignAdminRolePermission,
  createAdminRole,
  deleteAdminRole,
  getAdminPermissions,
  getAdminRoles,
  removeAdminRolePermission,
  updateAdminRole,
} from "../../services/adminService";

const IconPlus = () => (
  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
  </svg>
);

const IconX = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.6}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const IconShield = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z" />
  </svg>
);

const IconTrash = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 7h12M9 7V5h6v2m-7 3v7m4-7v7m4-7v7M7 7l1 12h8l1-12" />
  </svg>
);

const IconPermission = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
  </svg>
);

const IconEdit = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1-10l2 2m-2-2L9 14l-3 1 1-3 10-10z" />
  </svg>
);

const IconChevron = ({ open }) => (
  <svg
    className={`h-4 w-4 transition-transform ${open ? "rotate-90" : ""}`}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2.2}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
  </svg>
);

function humanizePermissionName(value) {
  return String(value || "")
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function groupPermissions(list) {
  const groups = new Map();
  list.forEach((perm) => {
    const name = String(perm?.name || "");
    if (!name) return;
    const [head, ...rest] = name.split("_");
    const key = (head || "OTHER").toUpperCase();
    const childLabel = rest.length > 0 ? rest.join("_") : "ACCESS";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ ...perm, childLabel });
  });
  return Array.from(groups.entries())
    .map(([key, items]) => ({
      key,
      label: humanizePermissionName(key),
      items: items.sort((a, b) => String(a.childLabel).localeCompare(String(b.childLabel))),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

function isProtectedAdminRole(role) {
  const n = String(role?.name || "").trim().toUpperCase();
  return n === "ADMIN" || n === "ROLE_ADMIN" || n === "SUPER_ADMIN" || n === "ROLE_SUPER_ADMIN";
}

export default function RolesApiPage() {
  const { accessToken } = useAuth();
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });
  const [editingRole, setEditingRole] = useState(null);
  const [selectedRole, setSelectedRole] = useState(null);
  const [draftPermissionSet, setDraftPermissionSet] = useState(new Set());
  const [expanded, setExpanded] = useState({});

  const permissionByName = useMemo(() => {
    const map = new Map();
    permissions.forEach((p) => map.set(String(p.name || "").toLowerCase(), p));
    return map;
  }, [permissions]);
  const permissionGroups = useMemo(() => groupPermissions(permissions), [permissions]);

  async function loadData({ silent = false } = {}) {
    if (!accessToken) return;
    if (!silent) setLoading(true);
    try {
      const [roleList, permissionList] = await Promise.all([
        getAdminRoles(accessToken),
        getAdminPermissions(accessToken),
      ]);
      setRoles(roleList);
      setPermissions(permissionList);
      setError("");
    } catch (e) {
      setError(e?.message || "Failed to load roles.");
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  useEffect(() => {
    if (!roles.length || !permissionGroups.length) return;
    setExpanded((prev) => {
      const next = { ...prev };
      roles.forEach((role) => {
        permissionGroups.forEach((group) => {
          const k = `${role.id}:${group.key}`;
          if (typeof next[k] !== "boolean") next[k] = false;
        });
      });
      return next;
    });
  }, [roles, permissionGroups]);

  async function handleCreateRole() {
    if (!form.name.trim()) return;
    if (!window.confirm(`Xác nhận tạo role "${form.name.trim()}"?`)) return;
    try {
      await createAdminRole(accessToken, {
        name: form.name.trim(),
        description: form.description.trim(),
      });
      setForm({ name: "", description: "" });
      setShowCreateModal(false);
      await loadData();
    } catch (e) {
      setError(e?.message || "Create role failed.");
    }
  }

  async function handleDeleteRole(roleId) {
    if (!window.confirm("Xác nhận xóa role này?")) return;
    try {
      await deleteAdminRole(accessToken, roleId);
      await loadData();
    } catch (e) {
      setError(e?.message || "Delete role failed.");
    }
  }

  function openEditRole(role) {
    setEditingRole({
      id: role.id,
      name: role.name || "",
      description: role.description || "",
    });
    setShowEditModal(true);
  }

  async function handleUpdateRole() {
    if (!editingRole?.id || !editingRole.name.trim()) return;
    if (!window.confirm(`Xác nhận cập nhật role "${editingRole.name.trim()}"?`)) return;
    try {
      await updateAdminRole(accessToken, editingRole.id, {
        name: editingRole.name.trim(),
        description: (editingRole.description || "").trim(),
      });
      setShowEditModal(false);
      setEditingRole(null);
      await loadData();
    } catch (e) {
      setError(e?.message || "Update role failed.");
    }
  }

  async function handleAttachPermission(roleId, permissionId) {
    if (!permissionId) return;
    await assignAdminRolePermission(accessToken, roleId, permissionId);
  }

  async function handleDetachPermission(roleId, permissionName) {
    const matched = permissionByName.get(String(permissionName || "").toLowerCase());
    if (!matched?.id) return;
    await removeAdminRolePermission(accessToken, roleId, matched.id);
  }

  function isAssigned(role, permissionName) {
    return (role.permissions || []).some(
      (perm) => String(perm || "").toLowerCase() === String(permissionName || "").toLowerCase(),
    );
  }

  function openPermissionModal(role) {
    setSelectedRole(role);
    setDraftPermissionSet(new Set((role.permissions || []).map((p) => String(p).toLowerCase())));
    setShowPermissionModal(true);
  }

  function togglePermissionDraft(permissionName, checked) {
    const key = String(permissionName || "").toLowerCase();
    setDraftPermissionSet((prev) => {
      const next = new Set(prev);
      if (checked) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  function toggleGroupDraft(group, checked) {
    setDraftPermissionSet((prev) => {
      const next = new Set(prev);
      group.items.forEach((item) => {
        const key = String(item.name || "").toLowerCase();
        if (checked) next.add(key);
        else next.delete(key);
      });
      return next;
    });
  }

  async function handleSavePermissionModal() {
    if (!selectedRole?.id) return;
    if (!window.confirm(`Xác nhận cập nhật phân quyền cho role "${selectedRole.name}"?`)) return;
    try {
      const current = new Set((selectedRole.permissions || []).map((p) => String(p).toLowerCase()));
      const toAdd = permissions.filter(
        (p) => draftPermissionSet.has(String(p.name || "").toLowerCase()) && !current.has(String(p.name || "").toLowerCase()),
      );
      const toRemove = (selectedRole.permissions || []).filter(
        (p) => !draftPermissionSet.has(String(p || "").toLowerCase()),
      );

      const addTasks = toAdd.map((p) => handleAttachPermission(selectedRole.id, p.id));
      const removeTasks = toRemove.map((name) => handleDetachPermission(selectedRole.id, name));
      await Promise.all([...addTasks, ...removeTasks]);
      const nextPermNames = permissions
        .filter((p) => draftPermissionSet.has(String(p.name || "").toLowerCase()))
        .map((p) => p.name);
      setRoles((prev) =>
        prev.map((r) =>
          r.id === selectedRole.id
            ? {
                ...r,
                permissions: nextPermNames,
                updatedAt: new Date().toISOString(),
              }
            : r,
        ),
      );
      setShowPermissionModal(false);
      setSelectedRole(null);
      await loadData({ silent: true });
    } catch (e) {
      setError(e?.message || "Update permissions failed.");
    }
  }

  function isDraftAssigned(permissionName) {
    return draftPermissionSet.has(String(permissionName || "").toLowerCase());
  }

  const rows = useMemo(
    () =>
      roles.map((role) => ({
        ...role,
        createdAtText: role.createdAt || "-",
        updatedAtText: role.updatedAt || "-",
      })),
    [roles],
  );

  return (
    <div className="space-y-4">
      {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</div>}

      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-[var(--text-2)]">Roles</p>
          <p className="mt-0.5 text-xs text-[var(--text-5)]">{roles.length} roles</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/50 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/20"
        >
          <IconPlus />
          New
        </button>
      </div>

      {loading ? (
        <div className="text-sm text-[var(--text-5)]">Loading roles...</div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)]">
          <table className="w-full table-fixed">
            <colgroup>
              <col className="w-[22%]" />
              <col className="w-[30%]" />
              <col className="w-[20%]" />
              <col className="w-[20%]" />
              <col className="w-[180px]" />
            </colgroup>
            <thead>
              <tr className="border-b border-[var(--bd-subtle)]">
                <th className="px-4 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-[var(--text-5)]">Role</th>
                <th className="px-4 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-[var(--text-5)]">Description</th>
                <th className="px-4 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-[var(--text-5)]">Created</th>
                <th className="px-4 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-[var(--text-5)]">Updated</th>
                <th className="px-4 py-2 text-right text-[11px] font-semibold uppercase tracking-wide text-[var(--text-5)]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--bd-subtle)]">
              {rows.map((role) => (
                <tr key={role.id} className="align-middle">
                  <td className="px-4 py-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-violet-500/30 bg-violet-500/15 text-violet-300">
                        <IconShield />
                      </span>
                      <p className="truncate text-sm font-semibold text-[var(--text-1)]">{role.name}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--text-3)] truncate">{role.description || "-"}</td>
                  <td className="px-4 py-3 text-sm text-[var(--text-4)]">{role.createdAtText}</td>
                  <td className="px-4 py-3 text-sm text-[var(--text-4)]">{role.updatedAtText}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {isProtectedAdminRole(role) && (
                        <span className="mr-1 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] text-cyan-300">
                          protected
                        </span>
                      )}
                      <button
                        onClick={() => openPermissionModal(role)}
                        className="rounded-md border border-cyan-500/40 bg-cyan-500/10 p-1.5 text-cyan-300 hover:bg-cyan-500/20"
                        title="Permissions"
                      >
                        <IconPermission />
                      </button>
                      <button
                        onClick={() => openEditRole(role)}
                        disabled={isProtectedAdminRole(role)}
                        className="rounded-md border border-amber-500/40 bg-amber-500/10 p-1.5 text-amber-300 hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-amber-500/10"
                        title="Edit"
                      >
                        <IconEdit />
                      </button>
                      <button
                        onClick={() => handleDeleteRole(role.id)}
                        disabled={isProtectedAdminRole(role)}
                        className="rounded-md border border-red-500/40 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-red-500/10"
                        title="Delete"
                      >
                        <IconTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-sm text-[var(--text-5)]">
                    No roles
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showPermissionModal && selectedRole &&
        createPortal(
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 backdrop-blur-[2px]" style={{ backgroundColor: "rgba(0,0,0,0.82)" }}>
          <div className="flex h-[620px] w-[95vw] md:w-[980px] md:min-w-[980px] md:max-w-[980px] flex-col space-y-3 rounded-2xl border border-slate-700 p-4 shadow-[0_24px_70px_rgba(0,0,0,0.65)]" style={{ backgroundColor: "#121626", opacity: 1 }}>
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--text-1)]">Permissions · {selectedRole.name}</p>
              <button
                onClick={() => {
                  setShowPermissionModal(false);
                  setSelectedRole(null);
                }}
                className="rounded-md border border-[var(--bd-normal)] p-1 text-[var(--text-4)]"
                aria-label="Close"
              >
                <IconX />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-slate-700 p-2.5" style={{ backgroundColor: "#0f1322", opacity: 1 }}>
              <div className="space-y-2">
                {permissionGroups.map((group) => {
                  const assignedCount = group.items.filter((item) => isDraftAssigned(item.name)).length;
                  const allChecked = assignedCount === group.items.length && group.items.length > 0;
                  const groupKey = `${selectedRole.id}:${group.key}`;
                  const open = expanded[groupKey] !== false;
                  return (
                    <div key={group.key} className="overflow-hidden rounded-lg border border-slate-700" style={{ backgroundColor: "#171b2b", opacity: 1 }}>
                      <div className="flex items-center gap-2 px-2.5 py-2" style={{ backgroundColor: "#171b2b", opacity: 1 }}>
                        <button
                          onClick={() => setExpanded((prev) => ({ ...prev, [groupKey]: !open }))}
                          className="text-[var(--text-4)] hover:text-[var(--text-2)]"
                          title={open ? "Collapse" : "Expand"}
                        >
                          <IconChevron open={open} />
                        </button>
                        <label className="flex items-center gap-2 text-xs text-[var(--text-3)]">
                          <input
                            type="checkbox"
                            checked={allChecked}
                            onChange={(e) => toggleGroupDraft(group, e.target.checked)}
                            className="h-3.5 w-3.5 accent-violet-500"
                          />
                          <span className="font-semibold">{group.label}</span>
                          <span className="text-[10px] text-[var(--text-5)]">
                            ({assignedCount}/{group.items.length})
                          </span>
                        </label>
                      </div>
                      {open && (
                        <div className="grid grid-cols-1 gap-2 border-t border-slate-700 p-2" style={{ backgroundColor: "#171b2b", opacity: 1 }}>
                          {group.items.map((item) => {
                            const assigned = isDraftAssigned(item.name);
                            return (
                              <label
                                key={`${selectedRole.id}-${item.id}`}
                                className="flex items-center gap-2 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-[var(--text-3)]" style={{ backgroundColor: "#202536", opacity: 1 }}
                              >
                                <input
                                  type="checkbox"
                                  checked={assigned}
                                  onChange={(e) => togglePermissionDraft(item.name, e.target.checked)}
                                  className="h-3.5 w-3.5 accent-violet-500"
                                />
                                <span className="truncate">{humanizePermissionName(item.childLabel)}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => {
                  setShowPermissionModal(false);
                  setSelectedRole(null);
                }}
                className="rounded-lg border border-[var(--bd-normal)] px-3 py-1.5 text-sm text-[var(--text-3)] hover:bg-[var(--bg-card)]"
              >
                Cancel
              </button>
              <button
                onClick={handleSavePermissionModal}
                className="rounded-lg border border-violet-500/50 bg-violet-500/15 px-3 py-1.5 text-sm font-semibold text-violet-200 hover:bg-violet-500/25"
              >
                Save
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {showEditModal && editingRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md space-y-3 rounded-2xl border border-[var(--bd-normal)] bg-gradient-to-b from-[var(--bg-card)] to-[rgba(76,53,160,0.14)] p-4 shadow-[0_16px_50px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--text-1)]">Edit Role</p>
              <button
                onClick={() => setShowEditModal(false)}
                className="rounded-md border border-[var(--bd-normal)] p-1 text-[var(--text-4)]"
                aria-label="Close"
              >
                <IconX />
              </button>
            </div>
            <input
              value={editingRole.name}
              onChange={(e) => setEditingRole((p) => ({ ...p, name: e.target.value }))}
              placeholder="Role name"
              className="w-full rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-2)]"
            />
            <input
              value={editingRole.description}
              onChange={(e) => setEditingRole((p) => ({ ...p, description: e.target.value }))}
              placeholder="Description"
              className="w-full rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-2)]"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setShowEditModal(false)}
                className="rounded-lg border border-[var(--bd-normal)] px-3 py-1.5 text-sm text-[var(--text-3)] hover:bg-[var(--bg-card)]"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateRole}
                className="rounded-lg border border-violet-500/40 px-3 py-1.5 text-sm font-semibold text-violet-300"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md space-y-3 rounded-2xl border border-[var(--bd-normal)] bg-gradient-to-b from-[var(--bg-card)] to-[rgba(76,53,160,0.14)] p-4 shadow-[0_16px_50px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--text-1)]">New Role</p>
              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-md border border-[var(--bd-normal)] p-1 text-[var(--text-4)]"
                aria-label="Close"
              >
                <IconX />
              </button>
            </div>
            <input
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Role name"
              className="w-full rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-2)]"
            />
            <input
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Description"
              className="w-full rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-2)]"
            />
            <button onClick={handleCreateRole} className="w-full rounded-lg border border-violet-500/40 px-3 py-2 text-sm font-semibold text-violet-300">
              Create
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


