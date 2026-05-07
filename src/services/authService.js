// Base URL is proxied via Vite → http://localhost:31090
const BASE = "/api/auth";

function buildApiError(json, fallbackMessage) {
  const message =
    json?.message || json?.resultDescription || json?.error || fallbackMessage;
  const err = new Error(message);

  if (json?.errors && typeof json.errors === "object") {
    err.fields = json.errors;
  }

  if (json?.resultCode) {
    err.code = json.resultCode;
  } else if (json?.code) {
    err.code = json.code;
  }

  return err;
}

/**
 * GET /api/auth/register/availability
 * @param {{ username?: string, email?: string }} params
 * @returns {Promise<{ usernameAvailable: boolean, emailAvailable: boolean }>}
 */
export async function checkRegisterAvailability({ username, email }) {
  const q = new URLSearchParams();
  if (username?.trim()) q.set("username", username.trim());
  if (email?.trim()) q.set("email", email.trim());

  const url = `${BASE}/register/availability${q.toString() ? `?${q}` : ""}`;
  const res = await fetch(url);
  const json = await res.json();

  if (!res.ok || json.success === false) {
    throw buildApiError(json, "Availability check failed.");
  }

  return json.data;
}

/**
 * POST /api/auth/register
 * @param {{ username: string, email: string, password: string }} payload
 * @returns {Promise<{ id: string, username: string, email: string }>}
 */
export async function register({ username, email, password }) {
  const res = await fetch(`${BASE}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password }),
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    throw buildApiError(json, "Register failed.");
  }

  return json.data;
}

/**
 * POST /api/auth/login
 * @param {{ username: string, password: string }} credentials
 * @returns {Promise<{ accessToken, refreshToken, accessTokenExpiresInMs, refreshTokenExpiresInMs, tokenType }>}
 * @throws {Error} with a human-readable message from the backend
 */
export async function login({ username, password }) {
  const res = await fetch(`${BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    throw buildApiError(json, "Login failed.");
  }

  return json.data;
}

/**
 * POST /api/auth/refresh-token
 * @param {string} refreshToken
 * @returns {Promise<{ accessToken, refreshToken, accessTokenExpiresInMs, refreshTokenExpiresInMs, tokenType }>}
 */
export async function refreshToken(refreshToken) {
  const res = await fetch(`${BASE}/refresh-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    throw buildApiError(json, "Token refresh failed.");
  }

  return json.data;
}

/**
 * GET /api/auth/me
 * @param {string} accessToken
 * @returns {Promise<{ id, username, email, avatarUrl, bio, emailVerified, createdAt, updatedAt, roles }>}
 */
export async function getMe(accessToken) {
  const res = await fetch(`${BASE}/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    throw buildApiError(json, "Failed to fetch user.");
  }

  return json.data;
}

/**
 * GET /api/auth/my-stats
 * @param {string} accessToken
 * @returns {Promise<{ postCount: number, draftCount: number, bookmarkCount: number, threadCount: number, commentCount: number, followedThreadCount: number, followedTagCount: number, followerCount: number, followingCount: number }>}
 */
export async function getMyStats(accessToken) {
  const res = await fetch(`${BASE}/my-stats`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    throw buildApiError(json, "Failed to fetch stats.");
  }

  return json.data;
}

/**
 * PUT /api/auth/me (multipart/form-data)
 * @param {string} accessToken
 * @param {{ username: string, email: string, bio?: string, image?: File|null }} payload
 * @returns {Promise<{ id, username, email, avatarUrl, bio, emailVerified, createdAt, updatedAt, roles }>}
 */
export async function updateMe(
  accessToken,
  { username, email, bio, image },
) {
  const formData = new FormData();
  formData.append("username", username);
  formData.append("email", email);
  formData.append("bio", bio || "");
  if (image instanceof File) {
    formData.append("image", image);
  }

  const res = await fetch(`${BASE}/me`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
  });

  const json = await res.json();

  if (!res.ok || json.success === false) {
    throw buildApiError(json, "Update profile failed.");
  }

  return json.data;
}

/**
 * POST /api/auth/me/email-verification/request-otp
 * @param {string} accessToken
 * @returns {Promise<{ email: string, expiresInSeconds: number }>}
 */
export async function requestEmailVerificationOtp(accessToken) {
  const res = await fetch(`${BASE}/me/email-verification/request-otp`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw buildApiError(json, "Failed to request OTP.");
  }
  return json.data;
}

/**
 * POST /api/auth/me/email-verification/verify-otp
 * @param {string} accessToken
 * @param {string} otp
 * @returns {Promise<{ id, username, email, avatarUrl, bio, emailVerified, createdAt, updatedAt, roles }>}
 */
export async function verifyEmailVerificationOtp(accessToken, otp) {
  const res = await fetch(`${BASE}/me/email-verification/verify-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ otp }),
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw buildApiError(json, "Failed to verify OTP.");
  }
  return json.data;
}
