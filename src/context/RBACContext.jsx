import { createContext, useContext, useState } from "react";
import { ROLES, DEFAULT_ROLE_PERMISSIONS } from "../utils/rbac";

// ─────────────────────────────────────────────────────────────────────────────
// Seed users (system roles: user / admin / super_admin)
// ─────────────────────────────────────────────────────────────────────────────
const INITIAL_USERS = [
  {
    id: 1,
    name: "Minh Tuấn",
    initials: "MT",
    email: "minhtuan@thinkflow.io",
    role: "super_admin",
    status: "active",
    joined: "Jan 12, 2026",
    gradient: "from-violet-600 to-indigo-700",
  },
  {
    id: 2,
    name: "Lan Anh",
    initials: "LA",
    email: "lananh@thinkflow.io",
    role: "admin",
    status: "active",
    joined: "Feb 3, 2026",
    gradient: "from-teal-500 to-cyan-600",
  },
  {
    id: 3,
    name: "Hoàng Nam",
    initials: "HN",
    email: "hoangnam@thinkflow.io",
    role: "admin",
    status: "active",
    joined: "Dec 20, 2025",
    gradient: "from-pink-500 to-rose-600",
  },
  {
    id: 4,
    name: "Phúc Nguyên",
    initials: "PN",
    email: "phucnguyen@thinkflow.io",
    role: "user",
    status: "banned",
    joined: "Mar 1, 2026",
    gradient: "from-amber-500 to-orange-600",
  },
  {
    id: 5,
    name: "Thu Hà",
    initials: "TH",
    email: "thuha@thinkflow.io",
    role: "user",
    status: "active",
    joined: "Mar 15, 2026",
    gradient: "from-emerald-500 to-green-600",
  },
  {
    id: 6,
    name: "Đức Anh",
    initials: "ĐA",
    email: "ducanh@thinkflow.io",
    role: "admin",
    status: "pending",
    joined: "Apr 1, 2026",
    gradient: "from-blue-500 to-sky-600",
  },
  {
    id: 7,
    name: "Mai Linh",
    initials: "ML",
    email: "mailinh@thinkflow.io",
    role: "user",
    status: "active",
    joined: "Apr 2, 2026",
    gradient: "from-fuchsia-500 to-purple-600",
  },
  {
    id: 8,
    name: "Quốc Bảo",
    initials: "QB",
    email: "quocbao@thinkflow.io",
    role: "user",
    status: "active",
    joined: "Apr 3, 2026",
    gradient: "from-lime-500 to-green-500",
  },
];

const RBACContext = createContext(null);

export function RBACProvider({ children }) {
  // The currently "logged-in" user — default is super_admin for demo
  const [currentUser, setCurrentUser] = useState(INITIAL_USERS[0]);

  // Full user list (role can be mutated by super_admin)
  const [users, setUsers] = useState(INITIAL_USERS);

  // Per-role permission sets — editable via the Roles & Permissions page
  const [rolePermissions, setRolePermissions] = useState(
    DEFAULT_ROLE_PERMISSIONS,
  );

  // Dynamic roles — starts from built-in ROLES, can be extended
  const [roles, setRoles] = useState(ROLES);

  function addRole(key, meta) {
    setRoles((prev) => ({ ...prev, [key]: meta }));
    setRolePermissions((prev) => ({
      ...prev,
      [key]: meta.defaultPermissions ?? [],
    }));
  }

  /**
   * Delete a custom role. Returns false (with reason) if blocked.
   * Callers should check users list first; this is a safety net.
   */
  function deleteRole(key) {
    const blocked = users.filter((u) => u.role === key);
    if (blocked.length > 0) return false;
    setRoles((prev) => {
      const c = { ...prev };
      delete c[key];
      return c;
    });
    setRolePermissions((prev) => {
      const c = { ...prev };
      delete c[key];
      return c;
    });
    return true;
  }

  function updateUserRole(userId, newRole) {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)),
    );
    // Keep currentUser in sync if their own role was changed
    if (currentUser.id === userId) {
      setCurrentUser((u) => ({ ...u, role: newRole }));
    }
  }

  function togglePermission(role, permission) {
    setRolePermissions((prev) => {
      const current = prev[role] ?? [];
      const updated = current.includes(permission)
        ? current.filter((p) => p !== permission)
        : [...current, permission];
      return { ...prev, [role]: updated };
    });
  }

  return (
    <RBACContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        users,
        updateUserRole,
        rolePermissions,
        togglePermission,
        roles,
        addRole,
        deleteRole,
      }}
    >
      {children}
    </RBACContext.Provider>
  );
}

export function useRBAC() {
  const ctx = useContext(RBACContext);
  if (!ctx) throw new Error("useRBAC must be inside RBACProvider");
  return ctx;
}
