import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function OAuthCallback() {
  const navigate = useNavigate();
  const { loginWithTokens } = useAuth();
  const [params] = useSearchParams();

  useEffect(() => {
    const accessToken = params.get("accessToken");
    const refreshToken = params.get("refreshToken");
    const oauthError = params.get("oauthError");

    if (oauthError) {
      navigate(`/login?oauthError=${encodeURIComponent(oauthError)}`, {
        replace: true,
      });
      return;
    }

    if (!accessToken || !refreshToken) {
      navigate("/login?oauthError=Missing%20OAuth%20tokens", { replace: true });
      return;
    }

    loginWithTokens({ accessToken, refreshToken, rememberMe: true })
      .then(() => navigate("/", { replace: true }))
      .catch(() =>
        navigate("/login?oauthError=OAuth%20login%20failed", {
          replace: true,
        }),
      );
  }, [params, loginWithTokens, navigate]);

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)] flex items-center justify-center">
      <p className="text-sm text-[var(--text-4)]">Completing social sign in...</p>
    </div>
  );
}
