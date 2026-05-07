const BASE = "/api/forum";
const FOLLOW_STATUS_TTL_MS = 5 * 60 * 1000;
const threadFollowStatusCache = new Map();
const threadFollowStatusInflight = new Map();

function getFollowStatusKey(threadId, accessToken = null) {
  return `${String(threadId)}::${accessToken ? `auth:${accessToken}` : "guest"}`;
}

function readFollowStatusCache(key) {
  const entry = threadFollowStatusCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > FOLLOW_STATUS_TTL_MS) {
    threadFollowStatusCache.delete(key);
    return null;
  }
  return entry.data;
}

function writeFollowStatusCache(key, data) {
  threadFollowStatusCache.set(key, { data, ts: Date.now() });
}

export function getCachedForumThreadFollowStatus(threadId, accessToken = null) {
  return readFollowStatusCache(getFollowStatusKey(threadId, accessToken));
}

export function prefetchForumThreadFollowStatus(threadId, accessToken = null) {
  return getForumThreadFollowStatus(threadId, accessToken).catch(() => null);
}

async function parseResponse(res, fallbackMessage) {
  const json = await res.json();
  if (!res.ok || json?.success === false) {
    throw new Error(json?.message || fallbackMessage);
  }
  return json?.data;
}

export async function getForumThreads({
  filter = "Recent",
  tag,
  page = 0,
  size = 20,
} = {}) {
  const params = new URLSearchParams({ filter, page, size });
  if (tag) params.set("tag", tag);
  const res = await fetch(`${BASE}/threads?${params.toString()}`);
  return parseResponse(res, "Failed to fetch forum threads.");
}

export async function getForumThreadDetail(threadId) {
  const res = await fetch(`${BASE}/threads/${threadId}`);
  return parseResponse(res, "Failed to fetch thread detail.");
}

export async function getForumThreadComments(threadId) {
  const res = await fetch(`${BASE}/threads/${threadId}/comments`);
  return parseResponse(res, "Failed to fetch thread comments.");
}

export async function toggleForumThreadVote(threadId, accessToken) {
  const res = await fetch(`${BASE}/threads/${threadId}/votes`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  return parseResponse(res, "Failed to vote thread.");
}

export async function addForumThreadComment(threadId, body, accessToken) {
  const res = await fetch(`${BASE}/threads/${threadId}/comments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ body }),
  });
  return parseResponse(res, "Failed to post comment.");
}

export async function getForumThreadFollowStatus(threadId, accessToken = null) {
  const key = getFollowStatusKey(threadId, accessToken);
  const cached = readFollowStatusCache(key);
  if (cached) return cached;
  if (threadFollowStatusInflight.has(key)) {
    return threadFollowStatusInflight.get(key);
  }

  const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  const request = fetch(`/api/forum/threads/${threadId}/follow/me`, {
    headers,
  })
    .then((res) => parseResponse(res, "Failed to fetch thread follow status."))
    .then((data) => {
      writeFollowStatusCache(key, data);
      return data;
    })
    .finally(() => {
      threadFollowStatusInflight.delete(key);
    });

  threadFollowStatusInflight.set(key, request);
  return request;
}

export async function followForumThread(threadId, accessToken) {
  const res = await fetch(`/api/forum/threads/${threadId}/follow`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await parseResponse(res, "Failed to follow thread.");
  writeFollowStatusCache(getFollowStatusKey(threadId, accessToken), data);
  return data;
}

export async function unfollowForumThread(threadId, accessToken) {
  const res = await fetch(`/api/forum/threads/${threadId}/follow`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await parseResponse(res, "Failed to unfollow thread.");
  writeFollowStatusCache(getFollowStatusKey(threadId, accessToken), data);
  return data;
}
