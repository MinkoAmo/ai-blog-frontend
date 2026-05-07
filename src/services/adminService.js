export async function getAdminFollowSummary(accessToken) {
  const res = await fetch(`/api/admin/follows/summary`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch follow summary.");
  }
  return json.data;
}

export async function getAdminUsers(accessToken) {
  const res = await fetch(`/api/admin/users`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch admin users.");
  }
  return Array.isArray(json.data) ? json.data : [];
}

export async function getAdminRoles(accessToken) {
  const res = await fetch(`/api/admin/roles`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch admin roles.");
  }
  return Array.isArray(json.data) ? json.data : [];
}

export async function createAdminRole(accessToken, payload) {
  const res = await fetch(`/api/admin/roles`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to create role.");
  }
  return json.data;
}

export async function updateAdminRole(accessToken, roleId, payload) {
  const res = await fetch(`/api/admin/roles/${roleId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to update role.");
  }
  return json.data;
}

export async function deleteAdminRole(accessToken, roleId) {
  const res = await fetch(`/api/admin/roles/${roleId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to delete role.");
  }
  return true;
}

export async function assignAdminRolePermission(accessToken, roleId, permissionId) {
  const res = await fetch(`/api/admin/roles/${roleId}/permissions/${permissionId}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to assign permission.");
  }
  return json.data;
}

export async function removeAdminRolePermission(accessToken, roleId, permissionId) {
  const res = await fetch(`/api/admin/roles/${roleId}/permissions/${permissionId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to remove permission.");
  }
  return json.data;
}

export async function getAdminPermissions(accessToken) {
  const res = await fetch(`/api/admin/permissions`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch permissions.");
  }
  return Array.isArray(json.data) ? json.data : [];
}

export async function createAdminPermission(accessToken, payload) {
  const res = await fetch(`/api/admin/permissions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to create permission.");
  }
  return json.data;
}

export async function updateAdminPermission(accessToken, permissionId, payload) {
  const res = await fetch(`/api/admin/permissions/${permissionId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to update permission.");
  }
  return json.data;
}

export async function deleteAdminPermission(accessToken, permissionId) {
  const res = await fetch(`/api/admin/permissions/${permissionId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to delete permission.");
  }
  return true;
}

export async function assignAdminUserRole(accessToken, userId, roleId) {
  const res = await fetch(`/api/admin/users/${userId}/roles/${roleId}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to assign role.");
  }
  return json.data;
}

export async function removeAdminUserRole(accessToken, userId, roleId) {
  const res = await fetch(`/api/admin/users/${userId}/roles/${roleId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to remove role.");
  }
  return json.data;
}

export async function lockAdminUser(accessToken, userId) {
  const res = await fetch(`/api/admin/users/${userId}/lock`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to lock account.");
  }
  return json.data;
}

export async function unlockAdminUser(accessToken, userId) {
  const res = await fetch(`/api/admin/users/${userId}/unlock`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to unlock account.");
  }
  return json.data;
}

export async function getAdminPostStatistics(
  accessToken,
  { days = 7, topLimit = 5, fromUtc, toUtc } = {},
) {
  const params = new URLSearchParams({ topLimit });
  if (fromUtc || toUtc) {
    if (fromUtc) params.set("fromUtc", fromUtc);
    if (toUtc) params.set("toUtc", toUtc);
  } else {
    params.set("days", days);
  }
  const res = await fetch(`/api/management/posts/statistics?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch post statistics.");
  }
  return json.data ?? null;
}

export async function getAdminActivityLogs(
  accessToken,
  { limit = 6, days = 7, sortBy = "created_at", sortDir = "desc" } = {},
) {
  const params = new URLSearchParams({ limit, days, sortBy, sortDir });
  const res = await fetch(`/api/admin/activity-logs/list?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch activity logs.");
  }
  return Array.isArray(json.data) ? json.data : [];
}

export async function getAdminFollowBookmarks(
  accessToken,
  { page = 0, size = 20 } = {},
) {
  const params = new URLSearchParams({ page, size });
  const res = await fetch(`/api/admin/follows/bookmarks?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch bookmarks.");
  }
  return json.data;
}

export async function deleteAdminFollowBookmark(accessToken, userId, postId) {
  const params = new URLSearchParams({ userId, postId });
  const res = await fetch(`/api/admin/follows/bookmarks?${params}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to delete bookmark relation.");
  }
  return true;
}

export async function getAdminFollowUsers(
  accessToken,
  { page = 0, size = 20 } = {},
) {
  const params = new URLSearchParams({ page, size });
  const res = await fetch(`/api/admin/follows/users?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch user follows.");
  }
  return json.data;
}

export async function deleteAdminFollowUser(
  accessToken,
  followerId,
  followedUserId,
) {
  const params = new URLSearchParams({ followerId, followedUserId });
  const res = await fetch(`/api/admin/follows/users?${params}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to delete user follow relation.");
  }
  return true;
}

export async function getAdminFollowTags(
  accessToken,
  { page = 0, size = 20 } = {},
) {
  const params = new URLSearchParams({ page, size });
  const res = await fetch(`/api/admin/follows/tags?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch tag follows.");
  }
  return json.data;
}

export async function deleteAdminFollowTag(accessToken, userId, tagId) {
  const params = new URLSearchParams({ userId, tagId });
  const res = await fetch(`/api/admin/follows/tags?${params}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to delete tag follow relation.");
  }
  return true;
}

export async function getAdminFollowThreads(
  accessToken,
  { page = 0, size = 20 } = {},
) {
  const params = new URLSearchParams({ page, size });
  const res = await fetch(`/api/admin/follows/threads?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch thread follows.");
  }
  return json.data;
}

export async function deleteAdminFollowThread(accessToken, userId, threadId) {
  const params = new URLSearchParams({ userId, threadId });
  const res = await fetch(`/api/admin/follows/threads?${params}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to delete thread follow relation.");
  }
  return true;
}

export async function getAdminComments(
  accessToken,
  { page = 0, size = 20, status = "all" } = {},
) {
  const params = new URLSearchParams({ page, size, status });
  const res = await fetch(`/api/admin/comments?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch comments.");
  }
  return json.data;
}

export async function updateAdminCommentStatus(accessToken, id, status, reason) {
  const params = new URLSearchParams({ status });
  if (reason && String(reason).trim()) params.set("reason", String(reason).trim());
  const res = await fetch(`/api/admin/comments/${id}/status?${params}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to update comment status.");
  }
  return json.data;
}

export async function deleteAdminComment(accessToken, id) {
  const res = await fetch(`/api/admin/comments/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to delete comment.");
  }
  return true;
}

export async function getManagementPendingPosts(
  accessToken,
  { pageNumber = 1, pageSize = 10 } = {},
) {
  const params = new URLSearchParams({ pageNumber, pageSize });
  const res = await fetch(`/api/management/posts/pending?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch pending posts.");
  }
  return json.data;
}

export async function getManagementPostsByStatus(
  accessToken,
  { status = "pending", pageNumber = 1, pageSize = 20 } = {},
) {
  const params = new URLSearchParams({ status, pageNumber, pageSize });
  const res = await fetch(`/api/management/posts/list?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch posts by status.");
  }
  return json.data;
}

export async function getManagementPostPreview(accessToken, postId) {
  const res = await fetch(`/api/management/posts/preview/${postId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch post preview.");
  }
  return json.data;
}

export async function moderateManagementPost(accessToken, postId, payload) {
  const res = await fetch(`/api/management/posts/${postId}/moderate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to moderate post.");
  }
  return json.data;
}

export async function getAdminAiSettings(accessToken) {
  const res = await fetch(`/api/admin/ai-settings`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch AI settings.");
  }
  return Array.isArray(json.data) ? json.data : [];
}

export async function updateAdminAiSetting(accessToken, key, value) {
  const res = await fetch(`/api/admin/ai-settings/${encodeURIComponent(key)}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ value }),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to update AI setting.");
  }
  return json.data;
}

export async function updateAdminAiSettingsBulk(accessToken, values) {
  const res = await fetch(`/api/admin/ai-settings/bulk`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ values }),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to update AI settings.");
  }
  return Array.isArray(json.data) ? json.data : [];
}

export async function reloadAdminAiSettings(accessToken) {
  const res = await fetch(`/api/admin/ai-settings/reload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to reload AI settings.");
  }
  return json.data;
}

export async function getManagementCategories(accessToken) {
  const res = await fetch(`/api/management/categories`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch categories.");
  }
  return Array.isArray(json.data) ? json.data : [];
}

export async function createManagementCategory(accessToken, payload) {
  const res = await fetch(`/api/management/categories`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to create category.");
  }
  return json.data;
}

export async function updateManagementCategory(accessToken, categoryId, payload) {
  const res = await fetch(`/api/management/categories/${categoryId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to update category.");
  }
  return json.data;
}

export async function deleteManagementCategory(accessToken, categoryId) {
  const res = await fetch(`/api/management/categories/${categoryId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to delete category.");
  }
  return true;
}

export async function getManagementTags(accessToken) {
  const res = await fetch(`/api/management/tags`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to fetch tags.");
  }
  return Array.isArray(json.data) ? json.data : [];
}

export async function createManagementTag(accessToken, payload) {
  const res = await fetch(`/api/management/tags`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to create tag.");
  }
  return json.data;
}

export async function updateManagementTag(accessToken, tagId, payload) {
  const res = await fetch(`/api/management/tags/${tagId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to update tag.");
  }
  return json.data;
}

export async function deleteManagementTag(accessToken, tagId) {
  const res = await fetch(`/api/management/tags/${tagId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to delete tag.");
  }
  return true;
}
