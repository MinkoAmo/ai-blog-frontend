/**
 * AI features — routed through the Java backend (/api/ai/...).
 * The backend fetches relevant tags from DB, calls the AI server, validates
 * results, and falls back to keyword matching if the AI server is unreachable.
 */

/**
 * Suggest tags for a post given title and content.
 *
 * Flow:
 *   Frontend → POST /api/ai/suggest-tags (Java backend, requires auth)
 *           → Backend lấy top 200 tag từ DB
 *           → Backend gọi AI server /ai/suggest-tags
 *           → Backend validate + trả về danh sách tag đã tồn tại trong DB
 *
 * @param {string} title        Post title
 * @param {string} content      Post content (plain text)
 * @param {string} accessToken  JWT access token
 * @returns {Promise<string[]>} Mảng tên tag gợi ý, [] nếu bỏ qua hoặc lỗi
 */
export async function suggestTags(title, content, accessToken) {
  const headers = { "Content-Type": "application/json" };
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  const res = await fetch("/api/ai/suggest-tags", {
    method: "POST",
    headers,
    body: JSON.stringify({ title: title || "", content: content || "" }),
  });

  if (!res.ok) {
    throw new Error(`suggest-tags error: ${res.status}`);
  }

  const data = await res.json();
  // data.data.tags (ServiceResult wrapper) may be null (skipped) or an array
  const tags = data?.data?.tags;
  return Array.isArray(tags) ? tags : [];
}
