import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  createManagementCategory,
  createManagementTag,
  deleteManagementCategory,
  deleteManagementTag,
  getManagementCategories,
  getManagementTags,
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

export default function AdminTaxonomyApiPage() {
  const { accessToken } = useAuth();
  const [section, setSection] = useState("categories");
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);

  async function loadData() {
    if (!accessToken) return;
    try {
      const [cat, tg] = await Promise.all([
        getManagementCategories(accessToken),
        getManagementTags(accessToken),
      ]);
      setCategories(cat);
      setTags(tg);
    } catch (e) {
      setError(e?.message || "Failed to load taxonomy.");
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  async function handleCreate() {
    if (!accessToken || !name.trim()) return;
    if (!window.confirm(`Xác nhận tạo ${section === "categories" ? "category" : "tag"} "${name.trim()}"?`)) return;
    try {
      if (section === "categories") {
        await createManagementCategory(accessToken, { name: name.trim(), description: "" });
      } else {
        await createManagementTag(accessToken, { name: name.trim() });
      }
      setName("");
      setShowCreateModal(false);
      await loadData();
    } catch (e) {
      setError(e?.message || "Create failed.");
    }
  }

  async function handleDelete(id) {
    if (!accessToken) return;
    if (!window.confirm(`Xác nhận xóa ${section === "categories" ? "category" : "tag"} này?`)) return;
    try {
      if (section === "categories") await deleteManagementCategory(accessToken, id);
      else await deleteManagementTag(accessToken, id);
      await loadData();
    } catch (e) {
      setError(e?.message || "Delete failed.");
    }
  }

  const data = section === "categories" ? categories : tags;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-2">
          <button onClick={() => setSection("categories")} className={`px-3 py-1 rounded text-xs border ${section === "categories" ? "border-violet-500/40 text-violet-300" : "border-[var(--bd-normal)] text-[var(--text-4)]"}`}>Categories</button>
          <button onClick={() => setSection("tags")} className={`px-3 py-1 rounded text-xs border ${section === "tags" ? "border-violet-500/40 text-violet-300" : "border-[var(--bd-normal)] text-[var(--text-4)]"}`}>Tags</button>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 px-3 py-1.5 text-xs font-semibold text-violet-300"
        >
          <IconPlus />
          New
        </button>
      </div>
      {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-xs px-3 py-2">{error}</div>}
      <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
        <div className="divide-y divide-[var(--bd-subtle)]">
          {data.map((x) => (
            <div key={x.id} className="px-4 py-3 flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-[var(--text-1)]">{x.name}</p>
                <p className="text-xs text-[var(--text-5)]">{x.slug}</p>
              </div>
              <button onClick={() => handleDelete(x.id)} className="px-2 py-1 rounded text-xs border border-red-500/40 text-red-300">Delete</button>
            </div>
          ))}
          {data.length === 0 && <div className="px-4 py-8 text-sm text-[var(--text-5)]">No data</div>}
        </div>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--text-1)]">
                New {section === "categories" ? "Category" : "Tag"}
              </p>
              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-md border border-[var(--bd-normal)] p-1 text-[var(--text-4)]"
                aria-label="Close"
              >
                <IconX />
              </button>
            </div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--bd-input)] text-[var(--text-1)]"
              placeholder={`New ${section === "categories" ? "category" : "tag"}`}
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
