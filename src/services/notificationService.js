const BASE = "/api/notifications";

async function parseResponse(res, fallbackMessage) {
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    const err = new Error(json?.message || fallbackMessage);
    err.status = res.status;
    throw err;
  }
  return json?.data;
}

export async function getMyNotifications(
  accessToken,
  { page = 0, size = 10 } = {},
) {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  const res = await fetch(`${BASE}?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return parseResponse(res, "Failed to fetch notifications.");
}

export async function getUnreadNotificationCount(accessToken) {
  const res = await fetch(`${BASE}/unread-count`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return parseResponse(res, "Failed to fetch unread notification count.");
}

export async function markNotificationAsRead(notificationId, accessToken) {
  const res = await fetch(`${BASE}/${notificationId}/read`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return parseResponse(res, "Failed to mark notification as read.");
}

export async function markAllNotificationsAsRead(accessToken) {
  const res = await fetch(`${BASE}/read-all`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return parseResponse(res, "Failed to mark all notifications as read.");
}

export function subscribeNotifications(accessToken, { onNotification, onConnected, onError }) {
  if (!accessToken) return () => {};
  const url = `${BASE}/stream?accessToken=${encodeURIComponent(accessToken)}`;
  const es = new EventSource(url);

  es.addEventListener("connected", (event) => {
    try {
      const data = JSON.parse(event.data || "{}");
      onConnected?.(data);
    } catch {
      onConnected?.({});
    }
  });

  es.addEventListener("notification", (event) => {
    try {
      const data = JSON.parse(event.data || "{}");
      onNotification?.(data);
    } catch {
      onNotification?.({});
    }
  });

  es.onerror = (error) => {
    onError?.(error);
  };

  return () => {
    es.close();
  };
}
