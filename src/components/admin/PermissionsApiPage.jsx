import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  createAdminPermission,
  deleteAdminPermission,
  getAdminPermissions,
  updateAdminPermission,
} from "../../services/adminService";

const IconPlus = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
  </svg>
);

const IconX = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.6}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

export default function PermissionsApiPage() {
  const { accessToken } = useAuth();
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });

  async function loadData() {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await getAdminPermissions(accessToken);
      setPermissions(data);
      setError("");
    } catch (e) {
      setError(e?.message || "Failed to load permissions.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  async function handleCreate() {
    if (!form.name.trim()) return;
    if (!window.confirm(`Xác nhận tạo permission "${form.name.trim()}"?`)) return;
    try {
      await createAdminPermission(accessToken, {
        name: form.name.trim(),
        description: form.description.trim(),
      });
      setForm({ name: "", description: "" });
      setShowCreateModal(false);
      await loadData();
    } catch (e) {
      setError(e?.message || "Create permission failed.");
    }
  }

  async function handleUpdate(permission) {
    const nextName = window.prompt("Permission name", permission.name);
    if (!nextName) return;
    const nextDesc = window.prompt("Description", permission.description || "") ?? "";
    if (!window.confirm(`Xác nhận cập nhật permission "${permission.name}"?`)) return;
    try {
      await updateAdminPermission(accessToken, permission.id, {
        name: nextName.trim(),
        description: nextDesc.trim(),
      });
      await loadData();
    } catch (e) {
      setError(e?.message || "Update permission failed.");
    }
  }

  async function handleDelete(permissionId) {
    if (!window.confirm("Xác nhận xóa permission này?")) return;
    try {
      await deleteAdminPermission(accessToken, permissionId);
      await loadData();
    } catch (e) {
      setError(e?.message || "Delete permission failed.");
    }
  }

  return (
    <div className="space-y-4">
      {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</div>}

      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-[var(--text-2)]">Permissions</p>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 px-3 py-1.5 text-xs font-semibold text-violet-300"
        >
          <IconPlus />
          New
        </button>
      </div>

      {loading ? (
        <div className="text-sm text-[var(--text-5)]">Loading permissions...</div>
      ) : (
        <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[var(--text-4)] border-b border-[var(--bd-subtle)]">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 w-40">Actions</th>
              </tr>
            </thead>
            <tbody>
              {permissions.map((p) => (
                <tr key={p.id} className="border-b border-[var(--bd-subtle)]">
                  <td className="px-4 py-3 text-[var(--text-2)]">{p.name}</td>
                  <td className="px-4 py-3 text-[var(--text-4)]">{p.description || "-"}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button onClick={() => handleUpdate(p)} className="rounded border border-[var(--bd-normal)] px-2 py-1 text-xs text-[var(--text-3)]">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(p.id)} className="rounded border border-red-500/40 px-2 py-1 text-xs text-red-300">
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {permissions.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-[var(--text-5)]">
                    No permissions
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--text-1)]">New Permission</p>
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
              placeholder="Permission name"
              className="w-full rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-2)]"
            />
            <input
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Description"
              className="w-full rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-2)]"
            />
            <button onClick={handleCreate} className="w-full rounded-lg border border-violet-500/40 px-3 py-2 text-sm font-semibold text-violet-300">
              Create
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
