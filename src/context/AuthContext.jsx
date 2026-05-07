import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
} from "react";
import {
  login as apiLogin,
  refreshToken as apiRefresh,
  getMe,
} from "../services/authService";

// ─── Storage helpers ─────────────────────────────────────────────────────────
const ACCESS_KEY = "tf_access_token";
const REFRESH_KEY = "tf_refresh_token";
const PERSIST_KEY = "tf_persist"; // "1" = saved to localStorage

function readTokens() {
  const persist = localStorage.getItem(PERSIST_KEY) === "1";
  const store = persist ? localStorage : sessionStorage;
  return {
    accessToken: store.getItem(ACCESS_KEY) ?? null,
    refreshToken: store.getItem(REFRESH_KEY) ?? null,
    persist,
  };
}

function saveTokens({ accessToken, refreshToken, persist }) {
  // Always clear both stores first so we never keep stale tokens from
  // a previous account/session.
  [localStorage, sessionStorage].forEach((s) => {
    s.removeItem(ACCESS_KEY);
    s.removeItem(REFRESH_KEY);
  });

  const store = persist ? localStorage : sessionStorage;
  store.setItem(ACCESS_KEY, accessToken);
  store.setItem(REFRESH_KEY, refreshToken);
  if (persist) localStorage.setItem(PERSIST_KEY, "1");
  else localStorage.removeItem(PERSIST_KEY);
}

function clearTokens() {
  [localStorage, sessionStorage].forEach((s) => {
    s.removeItem(ACCESS_KEY);
    s.removeItem(REFRESH_KEY);
  });
  localStorage.removeItem(PERSIST_KEY);
}

// ─── Context ─────────────────────────────────────────────────────────────────
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const initial = readTokens();

  const [accessToken, setAccessToken] = useState(initial.accessToken);
  const [refreshToken, setRefreshToken] = useState(initial.refreshToken);
  const [user, setUser] = useState(null);
  const latestAccessTokenRef = useRef(initial.accessToken);

  const isAuthenticated = !!accessToken;

  const applyAuthTokens = useCallback(
    async ({ accessToken: newAccessToken, refreshToken: newRefreshToken }, persist) => {
      saveTokens({
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        persist,
      });
      latestAccessTokenRef.current = newAccessToken;
      setUser(null);
      setAccessToken(newAccessToken);
      setRefreshToken(newRefreshToken);
      let me = null;
      try {
        me = await getMe(newAccessToken);
        if (latestAccessTokenRef.current === newAccessToken) {
          setUser(me);
        }
      } catch (_) {}
      return me;
    },
    [],
  );

  // Keep user info in sync with the active access token
  useEffect(() => {
    latestAccessTokenRef.current = accessToken ?? null;
    let active = true;

    if (!accessToken) {
      setUser(null);
      return undefined;
    }

    const hydrateUser = async () => {
      try {
        const me = await getMe(accessToken);
        if (!active) return;
        if (latestAccessTokenRef.current !== accessToken) return;
        setUser(me);
      } catch (_) {
        if (!active) return;
        if (latestAccessTokenRef.current !== accessToken) return;

        // Access token can expire; try one refresh before forcing logout.
        if (refreshToken) {
          try {
            const refreshed = await apiRefresh(refreshToken);
            const persist = localStorage.getItem(PERSIST_KEY) === "1";
            saveTokens({
              accessToken: refreshed.accessToken,
              refreshToken: refreshed.refreshToken,
              persist,
            });
            latestAccessTokenRef.current = refreshed.accessToken;
            setAccessToken(refreshed.accessToken);
            setRefreshToken(refreshed.refreshToken);
            const me = await getMe(refreshed.accessToken);
            if (!active) return;
            if (latestAccessTokenRef.current !== refreshed.accessToken) return;
            setUser(me);
            return;
          } catch (_) {}
        }

        // Refresh also failed -> force logged-out state.
        clearTokens();
        latestAccessTokenRef.current = null;
        setUser(null);
        setAccessToken(null);
        setRefreshToken(null);
      }
    };

    hydrateUser();

    return () => {
      active = false;
    };
  }, [accessToken, refreshToken]);

  /**
   * Login and persist tokens.
   * @param {{ username: string, password: string, rememberMe?: boolean }} opts
   */
  const login = useCallback(
    async ({ username, password, rememberMe = false }) => {
      const data = await apiLogin({ username, password });
      return applyAuthTokens(data, rememberMe);
    },
    [applyAuthTokens],
  );

  const loginWithTokens = useCallback(
    async ({ accessToken: newAccessToken, refreshToken: newRefreshToken, rememberMe = true }) => {
      return applyAuthTokens(
        { accessToken: newAccessToken, refreshToken: newRefreshToken },
        rememberMe,
      );
    },
    [applyAuthTokens],
  );

  /** Silently refresh the access token using the stored refresh token. */
  const refresh = useCallback(async () => {
    if (!refreshToken) throw new Error("No refresh token available.");
    const data = await apiRefresh(refreshToken);
    const persist = localStorage.getItem(PERSIST_KEY) === "1";
    saveTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      persist,
    });
    latestAccessTokenRef.current = data.accessToken;
    setAccessToken(data.accessToken);
    setRefreshToken(data.refreshToken);
    return data.accessToken;
  }, [refreshToken]);

  const logout = useCallback(() => {
    clearTokens();
    latestAccessTokenRef.current = null;
    setAccessToken(null);
    setRefreshToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        accessToken,
        user,
        setUser,
        login,
        loginWithTokens,
        logout,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
