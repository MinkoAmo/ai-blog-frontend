import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

const ServerStatusContext = createContext({
  isServerDown: false,
  checkServer: () => {},
});

export function useServerStatus() {
  return useContext(ServerStatusContext);
}

const HEALTH_URL = "/api/health";
const CHECK_INTERVAL_MS = 60_000; // 60s
const TIMEOUT_MS = 5_000;

async function healthCheck(signal) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(HEALTH_URL, {
      signal: signal || controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeout);
    return res.ok;
  } catch {
    clearTimeout(timeout);
    return false;
  }
}

export function ServerStatusProvider({ children }) {
  const [isServerDown, setIsServerDown] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const intervalRef = useRef(null);
  const checkingRef = useRef(false);

  const checkServer = useCallback(async () => {
    if (checkingRef.current) return;
    checkingRef.current = true;
    setIsChecking(true);
    const ok = await healthCheck();
    setIsServerDown(!ok);
    setIsChecking(false);
    checkingRef.current = false;
  }, []);

  // Periodic health check + pause when tab hidden.
  useEffect(() => {
    const clearPolling = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };

    const startPolling = () => {
      clearPolling();
      checkServer();
      intervalRef.current = setInterval(checkServer, CHECK_INTERVAL_MS);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        clearPolling();
      } else {
        startPolling();
      }
    };

    startPolling();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      clearPolling();
    };
  }, [checkServer]);

  return (
    <ServerStatusContext.Provider
      value={{ isServerDown, isChecking, checkServer }}
    >
      {children}
    </ServerStatusContext.Provider>
  );
}
