const BASE = "/api/posts";

// â”€â”€ Simple in-memory cache with TTL â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const cache = new Map(); // key â†’ { data, ts }
const inflight = new Map(); // key â†’ Promise  (deduplicates concurrent fetches)

function cacheGet(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function cacheSet(key, data) {
  cache.set(key, { data, ts: Date.now() });
}

// Wrap a fetch factory so concurrent calls with the same key share one request.
function dedupe(key, fetchFn) {
  const cached = cacheGet(key);
  if (cached) return Promise.resolve(cached);
  if (inflight.has(key)) return inflight.get(key);
  const promise = fetchFn()
    .then((data) => {
      cacheSet(key, data);
      inflight.delete(key);
      return data;
    })
    .catch((err) => {
      inflight.delete(key);
      throw err;
    });
  inflight.set(key, promise);
  return promise;
}

/**
 * Synchronous cache read â€” returns cached array or null (no fetch).
 * Use to initialize component state and skip the loading skeleton when warm.
 */
export function getPostsCached({
  limit = 6,
  sortBy = "published_at",
  sortDir = "desc",
  categoryId,
} = {}) {
  const params = new URLSearchParams({ limit, sortBy, sortDir });
  if (categoryId != null) params.set("categoryId", categoryId);
  return cacheGet(params.toString());
}

/** Invalidate all cached post lists (call after create/update/delete). */
export function invalidatePostsCache() {
  cache.clear();
  postDetailCache.clear();
}

// â”€â”€ Per-post cache â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const postDetailCache = new Map();
const bookmarkStatusCache = new Map();
const bookmarkStatusInflight = new Map();

function bookmarkStatusKey(postId, accessToken = null) {
  return `${String(postId)}::${accessToken ? `auth:${accessToken}` : "guest"}`;
}

export function getCachedPostBookmarkStatus(postId, accessToken = null) {
  return cacheGet(bookmarkStatusKey(postId, accessToken));
}

export function prefetchPostBookmarkStatus(postId, accessToken = null) {
  return getPostBookmarkStatus(postId, accessToken).catch(() => null);
}

/**
 * GET /api/posts/{postId}
 * @param {string} postId
 * @returns {Promise<object>}
 */
export async function getPost(postId) {
  const cached = postDetailCache.get(postId);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) return cached.data;

  const res = await fetch(`${BASE}/${postId}`);
  const json = await res.json();

  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Post not found.");
  }

  const data = json.data;
  postDetailCache.set(postId, { data, ts: Date.now() });
  return data;
}

/**
 * GET /api/posts/page  (offset pagination)
 * @param {{ pageNumber?, pageSize?, sortBy?, sortDir?, categoryId? }} opts
 * @returns {Promise<{ content: Array, hasNext: boolean, totalPages: number, pageNumber: number }>}
 */
export async function getPostsPage({
  pageNumber = 1,
  pageSize = 6,
  sortBy = "published_at",
  sortDir = "desc",
  categoryId,
  tagSlug,
} = {}) {
  const params = new URLSearchParams({ pageNumber, pageSize, sortBy, sortDir });
  if (categoryId != null) params.set("categoryId", categoryId);
  if (tagSlug) params.set("tagSlug", tagSlug);
  const key = `page:${params.toString()}`;

  return dedupe(key, async () => {
    const res = await fetch(`${BASE}/page?${params}`);
    const json = await res.json();
    if (!res.ok || json.success === false)
      throw new Error(json.message || "Failed to fetch posts.");
    return json.data;
  });
}

/**
 * GET /api/posts/list  â€” trending (most-interacted in last N days)
 * @param {{ limit?, days? }} opts
 * @returns {Promise<Array>}
 */
export function getTrendingPostsCached({ limit = 4, days = 7 } = {}) {
  const params = new URLSearchParams({
    limit,
    sortBy: "view_count",
    sortDir: "desc",
    days,
  });
  return cacheGet(`trending:${params.toString()}`);
}

export async function getTrendingPosts({ limit = 4, days = 7 } = {}) {
  const params = new URLSearchParams({
    limit,
    sortBy: "view_count",
    sortDir: "desc",
    days,
  });
  const key = `trending:${params.toString()}`;

  return dedupe(key, async () => {
    const res = await fetch(`${BASE}/list?${params}`);
    const json = await res.json();
    if (!res.ok || json.success === false)
      throw new Error(json.message || "Failed to fetch trending posts.");
    return json.data ?? [];
  });
}

/**
 * GET /api/posts/{postId}/comments
 * @param {string} postId
 * @returns {Promise<Array>}
 */
export async function getPostComments(postId) {
  const res = await fetch(`${BASE}/${postId}/comments`);
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch comments.");
  return json.data ?? [];
}

/**
 * GET /api/posts/{postId}/tags
 * @param {string} postId
 * @returns {Promise<Array<{id:number,name:string,slug:string}>>}
 */
export async function getPostTags(postId) {
  const res = await fetch(`${BASE}/${postId}/tags`);
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch tags.");
  return json.data ?? [];
}

/**
 * GET /api/posts/{postId}/likes/count
 * @param {string} postId
 * @returns {Promise<number>}
 */
export async function getPostLikesCount(postId) {
  const res = await fetch(`${BASE}/${postId}/likes/count`);
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch likes count.");
  return json.data?.likeCount ?? json.data ?? 0;
}

/**
 * GET /api/posts/{postId}/comments/count
 * @param {string} postId
 * @returns {Promise<number>}
 */
export async function getPostCommentsCount(postId) {
  const res = await fetch(`${BASE}/${postId}/comments/count`);
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch comments count.");
  return json.data?.commentCount ?? json.data ?? 0;
}

/**
 * GET /api/posts/list
 * @param {{ limit?, sortBy?, sortDir?, categoryId? }} opts
 * @returns {Promise<Array>}
 */
export async function getPosts({
  limit = 6,
  sortBy = "published_at",
  sortDir = "desc",
  categoryId,
  tagSlug,
} = {}) {
  const params = new URLSearchParams({ limit, sortBy, sortDir });
  if (categoryId != null) params.set("categoryId", categoryId);
  if (tagSlug) params.set("tagSlug", tagSlug);
  const key = params.toString();

  return dedupe(key, async () => {
    const res = await fetch(`${BASE}/list?${params}`);
    const json = await res.json();
    if (!res.ok || json.success === false)
      throw new Error(json.message || "Failed to fetch posts.");
    return json.data ?? [];
  });
}

/**
 * GET /api/posts/{postId}/likes/me
 * Kiá»ƒm tra user hiá»‡n táº¡i Ä‘Ã£ like bÃ i viáº¿t chÆ°a (tráº£ vá» liked=false náº¿u chÆ°a Ä‘Äƒng nháº­p).
 * @param {string} postId
 * @param {string|null} accessToken
 * @returns {Promise<{ postId: string, liked: boolean, likeCount: number }>}
 */
export async function getLikeStatus(postId, accessToken) {
  const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  const res = await fetch(`${BASE}/${postId}/likes/me`, { headers });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch like status.");
  return json.data;
}

/**
 * POST /api/posts/{postId}/likes  â€” Like bÃ i viáº¿t (yÃªu cáº§u Ä‘Äƒng nháº­p)
 * @param {string} postId
 * @param {string} accessToken
 * @returns {Promise<{ postId: string, liked: boolean, likeCount: number, message: string }>}
 */
export async function likePost(postId, accessToken) {
  const res = await fetch(`${BASE}/${postId}/likes`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to like post.");
  return json.data;
}

/**
 * DELETE /api/posts/{postId}/likes  â€” Bá» like bÃ i viáº¿t (yÃªu cáº§u Ä‘Äƒng nháº­p)
 * @param {string} postId
 * @param {string} accessToken
 * @returns {Promise<{ postId: string, liked: boolean, likeCount: number, message: string }>}
 */
export async function unlikePost(postId, accessToken) {
  const res = await fetch(`${BASE}/${postId}/likes`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to unlike post.");
  return json.data;
}

/**
 * GET /api/posts/{postId}/comments/{commentId}/likes/me
 * @returns {Promise<{ commentId: string, liked: boolean, likeCount: number }>}
 */
export async function getCommentLikeStatus(postId, commentId, accessToken = null) {
  const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  const res = await fetch(`${BASE}/${postId}/comments/${commentId}/likes/me`, { headers });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch comment like status.");
  return json.data;
}

/**
 * POST /api/posts/{postId}/comments/{commentId}/likes
 */
export async function likeComment(postId, commentId, accessToken) {
  const res = await fetch(`${BASE}/${postId}/comments/${commentId}/likes`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to like comment.");
  return json.data;
}

/**
 * DELETE /api/posts/{postId}/comments/{commentId}/likes
 */
export async function unlikeComment(postId, commentId, accessToken) {
  const res = await fetch(`${BASE}/${postId}/comments/${commentId}/likes`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to unlike comment.");
  return json.data;
}

/**
 * POST /api/posts/{postId}/comments  â€” ÄÄƒng bÃ¬nh luáº­n (yÃªu cáº§u Ä‘Äƒng nháº­p)
 * @param {string} postId
 * @param {string} content
 * @param {string} accessToken
 * @param {string|null} parentId  â€” ID bÃ¬nh luáº­n cha (null = top-level)
 * @returns {Promise<CommentResponse>}
 */
export async function addComment(
  postId,
  content,
  accessToken,
  parentId = null,
) {
  const body = { content };
  if (parentId) body.parentId = parentId;
  const res = await fetch(`${BASE}/${postId}/comments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to post comment.");
  return json.data;
}

/**
 * GET /api/tags?limit=N  â€” Danh sÃ¡ch tag Ä‘ang hoáº¡t Ä‘á»™ng (public)
 * @param {number} limit
 * @param {number|null} days
 * @returns {Promise<Array<{id:number,name:string,slug:string,usageCount:number}>>}
 */
export async function getTags(limit = 20, days = null) {
  const safeDays = Number.isFinite(days) && days > 0 ? Math.floor(days) : null;
  const key = `tags:${limit}:${safeDays ?? "all"}`;
  return dedupe(key, async () => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (safeDays != null) params.set("days", String(safeDays));
    const res = await fetch(`/api/tags?${params.toString()}`);
    const json = await res.json();
    if (!res.ok || json.success === false)
      throw new Error(json.message || "Failed to fetch tags.");
    return json.data ?? [];
  });
}

/**
 * GET /api/tags/{slug}/stats  â€” Thá»‘ng kÃª tag (public)
 * @param {string} slug
 * @returns {Promise<{slug:string,totalPosts:number,totalThreads:number,followerCount:number}>}
 */
export async function getTagStats(slug) {
  const safeSlug = String(slug || "").trim();
  if (!safeSlug) throw new Error("Tag slug is required.");

  const key = `tag:stats:${safeSlug}`;
  return dedupe(key, async () => {
    const res = await fetch(`/api/tags/${encodeURIComponent(safeSlug)}/stats`);
    const json = await res.json();
    if (!res.ok || json.success === false)
      throw new Error(json.message || "Failed to fetch tag stats.");
    return (
      json.data ?? {
        slug: safeSlug,
        totalPosts: 0,
        totalThreads: 0,
        followerCount: 0,
      }
    );
  });
}

/**
 * GET /api/tags/{slug}/follow/me
 * @param {string} slug
 * @param {string|null} accessToken
 * @returns {Promise<{slug:string,following:boolean,followerCount:number}>}
 */
export async function getTagFollowStatus(slug, accessToken = null) {
  const safeSlug = String(slug || "").trim();
  if (!safeSlug) throw new Error("Tag slug is required.");

  const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  const res = await fetch(
    `/api/tags/${encodeURIComponent(safeSlug)}/follow/me`,
    {
      headers,
    },
  );
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch tag follow status.");
  return json.data;
}

/**
 * POST /api/tags/{slug}/follow
 * @param {string} slug
 * @param {string} accessToken
 * @returns {Promise<{slug:string,following:boolean,followerCount:number}>}
 */
export async function followTag(slug, accessToken) {
  const safeSlug = String(slug || "").trim();
  if (!safeSlug) throw new Error("Tag slug is required.");

  const res = await fetch(`/api/tags/${encodeURIComponent(safeSlug)}/follow`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to follow tag.");
  return json.data;
}

/**
 * DELETE /api/tags/{slug}/follow
 * @param {string} slug
 * @param {string} accessToken
 * @returns {Promise<{slug:string,following:boolean,followerCount:number}>}
 */
export async function unfollowTag(slug, accessToken) {
  const safeSlug = String(slug || "").trim();
  if (!safeSlug) throw new Error("Tag slug is required.");

  const res = await fetch(`/api/tags/${encodeURIComponent(safeSlug)}/follow`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to unfollow tag.");
  return json.data;
}

/**
 * GET /api/posts/stats  â€” Thá»‘ng kÃª nhanh: tá»•ng bÃ i viáº¿t & tá»•ng tÃ¡c giáº£ (public)
 * @returns {Promise<{totalPosts:number,totalAuthors:number}>}
 */
export async function getPostStats() {
  const key = "posts:stats";
  return dedupe(key, async () => {
    const res = await fetch(`${BASE}/stats`);
    const json = await res.json();
    if (!res.ok || json.success === false)
      throw new Error(json.message || "Failed to fetch post stats.");
    return json.data;
  });
}

/**
 * GET /api/author/posts  â€” BÃ i viáº¿t cá»§a chÃ­nh mÃ¬nh (yÃªu cáº§u Ä‘Äƒng nháº­p + author role)
 * @param {string} accessToken
 * @param {{ pageNumber?, pageSize? }} opts
 * @returns {Promise<{ content: Array, hasNext: boolean, totalPages: number, totalElements: number }>}
 */
export async function getAuthorPublic(username) {
  const res = await fetch(`/api/users/${encodeURIComponent(username)}/public`);
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch author info.");
  return json.data;
}

export async function getAuthorPosts(username, limit = 20) {
  const params = new URLSearchParams({ limit });
  const res = await fetch(
    `/api/users/${encodeURIComponent(username)}/posts?${params}`,
  );
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch author posts.");
  return json.data;
}

export async function getMyPosts(
  accessToken,
  { pageNumber = 1, pageSize = 10 } = {},
) {
  const params = new URLSearchParams({ pageNumber, pageSize });
  const res = await fetch(`/api/author/posts?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch your posts.");
  return json.data;
}

// â”€â”€ Bookmark & Follow list APIs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/**
 * GET /api/me/bookmarks â€” Danh sÃ¡ch bÃ i viáº¿t Ä‘Ã£ bookmark
 * @param {string} accessToken
 * @param {{ page?, size? }} opts
 */
export async function getMyActivityThreads(
  accessToken,
  { page = 0, size = 10 } = {},
) {
  const params = new URLSearchParams({ page, size });
  const res = await fetch(`/api/author/activity/threads?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch your threads.");
  return json.data;
}

export async function getMyPostDetail(accessToken, postId) {
  const res = await fetch(`/api/author/posts/${postId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch post detail.");
  return json.data;
}

/**
 * POST /api/author/posts — Tạo bài viết mới (draft hoặc pending)
 * @param {string} accessToken
 * @param {{
 *   title: string,
 *   content: string,
 *   categoryId: number,
 *   tagIds?: Array<number>,
 *   submittedTagNames?: Array<string>,
 *   thumbnailUrl?: string|null,
 *   saveDraft?: boolean
 * }} payload
 * @returns {Promise<object>}
 */
export async function createAuthorPost(accessToken, payload) {
  const formData = new FormData();
  const {
    thumbnailFile = null,
    ...postPayload
  } = payload || {};
  formData.append("payload", JSON.stringify(postPayload));
  if (thumbnailFile instanceof File) {
    formData.append("thumbnailFile", thumbnailFile);
  }

  const res = await fetch(`/api/author/posts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to create post.");
  }
  invalidatePostsCache();
  return json.data;
}

export async function updateAuthorPost(accessToken, postId, payload) {
  const formData = new FormData();
  const {
    thumbnailFile = null,
    ...postPayload
  } = payload || {};
  formData.append("payload", JSON.stringify(postPayload));
  if (thumbnailFile instanceof File) {
    formData.append("thumbnailFile", thumbnailFile);
  }

  const res = await fetch(`/api/author/posts/${postId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to update post.");
  }
  invalidatePostsCache();
  return json.data;
}

/**
 * DELETE /api/author/posts/{postId}
 * @param {string} accessToken
 * @param {string|number} postId
 * @returns {Promise<null>}
 */
export async function deleteAuthorPost(accessToken, postId) {
  const res = await fetch(`/api/author/posts/${postId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to delete post.");
  }
  invalidatePostsCache();
  return null;
}

/**
 * POST /api/author/posts/content-images — Upload ảnh nội dung bài viết
 * @param {string} accessToken
 * @param {File} image
 * @returns {Promise<{url:string,storedPath:string}>}
 */
export async function uploadPostContentImage(accessToken, image) {
  const formData = new FormData();
  formData.append("image", image);

  const res = await fetch(`/api/author/posts/content-images`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to upload post image.");
  }
  return json.data;
}

/**
 * GET /api/posts/{postId}/bookmark/me
 * @param {string} postId
 * @param {string|null} accessToken
 * @returns {Promise<{following:boolean,followerCount:number}>}
 */
export async function getPostBookmarkStatus(postId, accessToken = null) {
  const key = bookmarkStatusKey(postId, accessToken);
  const cached = cacheGet(key);
  if (cached) return cached;
  if (bookmarkStatusInflight.has(key)) return bookmarkStatusInflight.get(key);

  const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  const request = fetch(`/api/posts/${postId}/bookmark/me`, { headers })
    .then(async (res) => {
      const json = await res.json();
      if (!res.ok || json.success === false) {
        throw new Error(json.message || "Failed to fetch bookmark status.");
      }
      const data = json.data;
      cacheSet(key, data);
      return data;
    })
    .finally(() => {
      bookmarkStatusInflight.delete(key);
    });

  bookmarkStatusInflight.set(key, request);
  return request;
}

/**
 * POST /api/posts/{postId}/bookmark
 * @param {string} postId
 * @param {string} accessToken
 */
export async function bookmarkPost(postId, accessToken) {
  const res = await fetch(`/api/posts/${postId}/bookmark`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to bookmark post.");
  cacheSet(bookmarkStatusKey(postId, accessToken), json.data);
  return json.data;
}

/**
 * DELETE /api/posts/{postId}/bookmark
 * @param {string} postId
 * @param {string} accessToken
 */
export async function unbookmarkPost(postId, accessToken) {
  const res = await fetch(`/api/posts/${postId}/bookmark`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to unbookmark post.");
  cacheSet(bookmarkStatusKey(postId, accessToken), json.data);
  return json.data;
}

export async function getMyActivityComments(
  accessToken,
  { page = 0, size = 10 } = {},
) {
  const params = new URLSearchParams({ page, size });
  const res = await fetch(`/api/author/activity/comments?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch your comments.");
  return json.data;
}

export async function getMyActivitySummary(accessToken) {
  const res = await fetch(`/api/author/activity/summary`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch activity summary.");
  return json.data;
}

export async function getMyBookmarks(
  accessToken,
  { page = 0, size = 10 } = {},
) {
  const params = new URLSearchParams({ page, size });
  const res = await fetch(`/api/me/bookmarks?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch bookmarks.");
  return json.data;
}

/**
 * GET /api/me/following/threads â€” Danh sÃ¡ch thread Ä‘Ã£ follow
 * @param {string} accessToken
 * @param {{ page?, size? }} opts
 */
export async function getMyFollowedThreads(
  accessToken,
  { page = 0, size = 10 } = {},
) {
  const params = new URLSearchParams({ page, size });
  const res = await fetch(`/api/me/following/threads?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch followed threads.");
  return json.data;
}

/**
 * GET /api/me/following/tags â€” Danh sÃ¡ch tag Ä‘Ã£ follow
 * @param {string} accessToken
 * @param {{ page?, size? }} opts
 */
export async function getMyFollowedTags(
  accessToken,
  { page = 0, size = 10 } = {},
) {
  const params = new URLSearchParams({ page, size });
  const res = await fetch(`/api/me/following/tags?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch followed tags.");
  return json.data;
}

/**
 * GET /api/me/bookmarks/tags — Danh sách tag đã lưu
 * @param {string} accessToken
 * @param {{ page?, size? }} opts
 */
export async function getMyBookmarkedTags(
  accessToken,
  { page = 0, size = 10 } = {},
) {
  const params = new URLSearchParams({ page, size });
  const headers = { Authorization: `Bearer ${accessToken}` };

  const primary = await fetch(`/api/me/bookmarks/tags?${params}`, { headers });
  if (primary.status === 404) {
    const fallback = await fetch(`/api/me/following/tags?${params}`, {
      headers,
    });
    const fallbackJson = await fallback.json();
    if (!fallback.ok || fallbackJson.success === false) {
      throw new Error(
        fallbackJson.message || "Failed to fetch bookmarked tags.",
      );
    }
    return fallbackJson.data;
  }

  const json = await primary.json();
  if (!primary.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch bookmarked tags.");
  return json.data;
}

/**
 * GET /api/me/following/summary â€” Tá»•ng há»£p sá»‘ lÆ°á»£ng bookmark/follow
 * @param {string} accessToken
 */
export async function getMyFollowingSummary(accessToken) {
  const res = await fetch(`/api/me/following/summary`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Failed to fetch following summary.");
  return json.data;
}

/**
 * GET /api/posts/search?keyword=...&pageNumber=1&pageSize=10
 * @param {string} keyword
 * @param {{ pageNumber?: number, pageSize?: number }} opts
 * @returns {Promise<{ content: Array, hasNext: boolean, totalElements: number }>}
 */
export async function searchPosts(keyword, { pageNumber = 1, pageSize = 8 } = {}) {
  const params = new URLSearchParams({ keyword, pageNumber, pageSize });
  const res = await fetch(`${BASE}/search?${params}`);
  const json = await res.json();
  if (!res.ok || json.success === false)
    throw new Error(json.message || "Search failed.");
  return json.data;
}
