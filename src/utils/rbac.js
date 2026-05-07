// ─────────────────────────────────────────────────────────────────────────────
// Role definitions
// ─────────────────────────────────────────────────────────────────────────────
export const ROLES = {
  user: {
    label: "User",
    color: "#3b82f6",
    badgeClass: "bg-blue-500/15 text-blue-300 border-blue-500/25",
    description: "Regular blog reader and writer",
  },
  admin: {
    label: "Admin",
    color: "#2dd4bf",
    badgeClass: "bg-teal-500/20 text-teal-300 border-teal-500/30",
    description: "Content moderator and manager",
  },
  super_admin: {
    label: "Super Admin",
    color: "#a78bfa",
    badgeClass: "bg-violet-500/20 text-violet-300 border-violet-500/30",
    description: "Full system access",
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Permission definitions
// ─────────────────────────────────────────────────────────────────────────────
export const PERMISSIONS = {
  create_post: {
    label: "Create Post",
    group: "Content",
    description: "Can create new posts",
  },
  edit_own_post: {
    label: "Edit Own Post",
    group: "Content",
    description: "Can edit their own posts",
  },
  approve_post: {
    label: "Approve Post",
    group: "Content",
    description: "Can approve pending posts",
  },
  delete_post: {
    label: "Delete Post",
    group: "Content",
    description: "Can delete any post",
  },
  manage_comments: {
    label: "Manage Comments",
    group: "Content",
    description: "Can moderate comments",
  },
  manage_users: {
    label: "Manage Users",
    group: "System",
    description: "Can view and edit users",
  },
  assign_roles: {
    label: "Assign Roles",
    group: "System",
    description: "Can change user roles",
  },
  full_access: {
    label: "Full Access",
    group: "System",
    description: "Unrestricted system access",
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Default permission sets per role
// ─────────────────────────────────────────────────────────────────────────────
export const DEFAULT_ROLE_PERMISSIONS = {
  user: ["create_post", "edit_own_post"],
  admin: [
    "create_post",
    "edit_own_post",
    "approve_post",
    "delete_post",
    "manage_comments",
  ],
  super_admin: [
    "create_post",
    "edit_own_post",
    "approve_post",
    "delete_post",
    "manage_comments",
    "manage_users",
    "assign_roles",
    "full_access",
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Check if a role has a specific permission.
 * @param {string} role - "user" | "admin" | "super_admin"
 * @param {string} permission - permission key
 * @param {Record<string, string[]>} [rolePermissions] - optional override map
 */
export function hasPermission(
  role,
  permission,
  rolePermissions = DEFAULT_ROLE_PERMISSIONS,
) {
  return rolePermissions[role]?.includes(permission) ?? false;
}

/** Roles that ship with the app and cannot be deleted. */
export const BUILT_IN_ROLES = new Set(["user", "admin", "super_admin"]);

/**
 * Returns true if the role is allowed to enter the admin panel.
 * @param {string} role
 * @param {Record<string, object>} [roles] - optional dynamic roles map
 */
export function canAccessAdmin(role, roles = ROLES) {
  return (
    role === "admin" || role === "super_admin" || roles[role]?.isAdmin === true
  );
}
