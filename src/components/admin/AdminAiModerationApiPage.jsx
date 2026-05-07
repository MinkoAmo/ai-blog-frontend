import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  getAdminAiSettings,
  getManagementPostsByStatus,
  reloadAdminAiSettings,
  updateAdminAiSettingsBulk,
} from "../../services/adminService";

function ThresholdSlider({ label, value, onChange }) {
  const numeric = Number(value ?? 0);
  const percent = Number.isFinite(numeric) ? Math.max(0, Math.min(100, Math.round(numeric * 100))) : 0;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(percent));

  function commit(nextValue) {
    const n = Number(nextValue);
    if (!Number.isFinite(n)) {
      setDraft(String(percent));
      setEditing(false);
      return;
    }
    const clamped = Math.max(0, Math.min(100, n));
    onChange((clamped / 100).toFixed(2));
    setDraft(String(Math.round(clamped)));
    setEditing(false);
  }

  return (
    <label className="text-xs text-[var(--text-4)]">
      {label}
      <div className="mt-1 flex items-center gap-3 rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-3 py-2">
        <input
          type="range"
          min="0"
          max="100"
          step="1"
          value={percent}
          onChange={(e) => onChange((Number(e.target.value) / 100).toFixed(2))}
          className="flex-1 h-1 cursor-pointer accent-blue-500"
        />
        {editing ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ""))}
            onBlur={() => commit(draft)}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit(draft);
              if (e.key === "Escape") {
                setDraft(String(percent));
                setEditing(false);
              }
            }}
            className="w-14 rounded-md border border-[var(--bd-normal)] bg-[var(--bg-card)] px-2 py-1 text-right text-sm text-[var(--text-2)] outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraft(String(percent));
              setEditing(true);
            }}
            className="min-w-[48px] text-right text-sm font-medium text-[var(--text-2)]"
            title="Click to edit"
          >
            {percent}%
          </button>
        )}
      </div>
    </label>
  );
}

function ToggleSwitch({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
        checked ? "bg-violet-500/70" : "bg-white/10"
      }`}
      aria-pressed={checked}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white transition ${
          checked ? "translate-x-5" : "translate-x-1"
        }`}
      />
    </button>
  );
}

function FeatureSection({ title, description, enabled, onToggle, children }) {
  return (
    <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-secondary)]">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--text-2)]">{title}</p>
          <p className="text-xs text-[var(--text-5)]">{description}</p>
        </div>
        <ToggleSwitch checked={enabled} onChange={onToggle} />
      </div>
      {enabled && <div className="border-t border-[var(--bd-subtle)] p-4">{children}</div>}
    </div>
  );
}

export default function AdminAiModerationApiPage() {
  const { accessToken } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const DEFAULT_SETTINGS = useMemo(
    () => ({
      ai_provider: "local",
      confidence_threshold_auto: 0.9,
      local_reject_threshold: 0.78,
      local_approve_threshold: 0.35,
      duplicate_score_threshold: 0.8,
      sentiment_min_chars: 100,
      summary_min_chars: 300,
      suggest_tags_min_chars: 100,
      max_retries: 3,
      enable_auto_moderation: true,
      enable_duplicate_check: true,
      enable_sentiment_analysis: true,
      enable_summary_generation: true,
      enable_tag_suggestion: true,
    }),
    []
  );
  const [settings, setSettings] = useState({
    ai_provider: "local",
    confidence_threshold_auto: 0.9,
    local_reject_threshold: 0.78,
    local_approve_threshold: 0.35,
    duplicate_score_threshold: 0.8,
    sentiment_min_chars: 100,
    summary_min_chars: 300,
    suggest_tags_min_chars: 100,
    max_retries: 3,
    enable_auto_moderation: true,
    enable_duplicate_check: true,
    enable_sentiment_analysis: true,
    enable_summary_generation: true,
    enable_tag_suggestion: true,
  });
  const [savedSettings, setSavedSettings] = useState(DEFAULT_SETTINGS);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState("");
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("settings");
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [pendingTab, setPendingTab] = useState(null);
  const [pendingPath, setPendingPath] = useState("");

  function normalizeSettings(raw) {
    return {
      ai_provider: String(raw.ai_provider ?? "local"),
      confidence_threshold_auto: Number(raw.confidence_threshold_auto ?? 0),
      local_reject_threshold: Number(raw.local_reject_threshold ?? 0),
      local_approve_threshold: Number(raw.local_approve_threshold ?? 0),
      duplicate_score_threshold: Number(raw.duplicate_score_threshold ?? 0),
      sentiment_min_chars: Number(raw.sentiment_min_chars ?? 0),
      summary_min_chars: Number(raw.summary_min_chars ?? 0),
      suggest_tags_min_chars: Number(raw.suggest_tags_min_chars ?? 0),
      max_retries: Number(raw.max_retries ?? 0),
      enable_auto_moderation: !!raw.enable_auto_moderation,
      enable_duplicate_check: !!raw.enable_duplicate_check,
      enable_sentiment_analysis: !!raw.enable_sentiment_analysis,
      enable_summary_generation: !!raw.enable_summary_generation,
      enable_tag_suggestion: !!raw.enable_tag_suggestion,
    };
  }

  const isDirty = JSON.stringify(normalizeSettings(settings)) !== JSON.stringify(normalizeSettings(savedSettings));

  async function loadData() {
    if (!accessToken) return;
    setLoading(true);
    try {
      const settingsList = await getAdminAiSettings(accessToken);
      const nextSettings = { ...DEFAULT_SETTINGS };
      const boolKeys = new Set([
        "enable_auto_moderation",
        "enable_duplicate_check",
        "enable_sentiment_analysis",
        "enable_summary_generation",
        "enable_tag_suggestion",
      ]);
      settingsList.forEach((it) => {
        if (!it?.key) return;
        if (boolKeys.has(it.key)) {
          const raw = String(it.value ?? "").toLowerCase();
          nextSettings[it.key] = raw === "true" || raw === "1" || raw === "yes" || it.value === true;
          return;
        }
        nextSettings[it.key] = it.value;
      });
      const normalized = normalizeSettings(nextSettings);
      setSettings(normalized);
      setSavedSettings(normalized);

      const [pending, approved, rejected] = await Promise.all([
        getManagementPostsByStatus(accessToken, { status: "pending", pageNumber: 1, pageSize: 10 }),
        getManagementPostsByStatus(accessToken, { status: "approved", pageNumber: 1, pageSize: 10 }),
        getManagementPostsByStatus(accessToken, { status: "rejected", pageNumber: 1, pageSize: 10 }),
      ]);

      setItems([
        ...(Array.isArray(pending?.content) ? pending.content : []),
        ...(Array.isArray(approved?.content) ? approved.content : []),
        ...(Array.isArray(rejected?.content) ? rejected.content : []),
      ]);
      setError("");
    } catch (e) {
      setError(e?.message || "Failed to fetch AI results.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  function updateField(key, value) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSaveSettings() {
    if (!accessToken) return;
    if (!window.confirm("Xác nhận lưu cấu hình AI?")) return;
    setSavingSettings(true);
    try {
      await updateAdminAiSettingsBulk(accessToken, {
        ai_provider: settings.ai_provider,
        confidence_threshold_auto: Number(settings.confidence_threshold_auto),
        local_reject_threshold: Number(settings.local_reject_threshold),
        local_approve_threshold: Number(settings.local_approve_threshold),
        duplicate_score_threshold: Number(settings.duplicate_score_threshold),
        sentiment_min_chars: Number(settings.sentiment_min_chars),
        summary_min_chars: Number(settings.summary_min_chars),
        suggest_tags_min_chars: Number(settings.suggest_tags_min_chars),
        max_retries: Number(settings.max_retries),
        enable_auto_moderation: !!settings.enable_auto_moderation,
        enable_duplicate_check: !!settings.enable_duplicate_check,
        enable_sentiment_analysis: !!settings.enable_sentiment_analysis,
        enable_summary_generation: !!settings.enable_summary_generation,
        enable_tag_suggestion: !!settings.enable_tag_suggestion,
      });
      const normalized = normalizeSettings(settings);
      setSettings(normalized);
      setSavedSettings(normalized);
      setSettingsMessage("AI settings saved.");
      setError("");
      return true;
    } catch (e) {
      setError(e?.message || "Save AI settings failed.");
      setSettingsMessage("");
      return false;
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleReloadSettings() {
    if (!accessToken) return;
    if (!window.confirm("Xác nhận tải lại cấu hình AI từ server?")) return;
    setSavingSettings(true);
    try {
      await reloadAdminAiSettings(accessToken);
      await loadData();
      setSettingsMessage("AI settings reloaded.");
      setError("");
    } catch (e) {
      setError(e?.message || "Reload AI settings failed.");
      setSettingsMessage("");
    } finally {
      setSavingSettings(false);
    }
  }

  function handleResetDefaults() {
    setSettings(DEFAULT_SETTINGS);
    setSettingsMessage("");
  }

  function requestLeave({ nextTab = null, nextPath = "" } = {}) {
    if (!isDirty) {
      if (nextTab) setActiveTab(nextTab);
      if (nextPath) navigate(nextPath);
      return;
    }
    setPendingTab(nextTab);
    setPendingPath(nextPath);
    setLeaveModalOpen(true);
  }

  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    };

    const onDocumentClick = (e) => {
      if (!isDirty) return;
      const anchor = e.target?.closest?.("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      if (!href || href.startsWith("#")) return;
      if (href.startsWith("http")) return;
      if (href === location.pathname) return;
      e.preventDefault();
      requestLeave({ nextPath: href });
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onDocumentClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onDocumentClick, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDirty, location.pathname]);

  async function handleSaveAndLeave() {
    const ok = await handleSaveSettings();
    if (!ok) return;
    setLeaveModalOpen(false);
    if (pendingTab) setActiveTab(pendingTab);
    if (pendingPath) navigate(pendingPath);
    setPendingTab(null);
    setPendingPath("");
  }

  function handleDiscardAndLeave() {
    setLeaveModalOpen(false);
    if (pendingTab) setActiveTab(pendingTab);
    if (pendingPath) navigate(pendingPath);
    setPendingTab(null);
    setPendingPath("");
  }

  return (
    <div className="space-y-4">
      <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-1">
        {[
          { id: "settings", label: "AI Settings" },
          { id: "history", label: "AI Moderation History" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              if (tab.id === activeTab) return;
              if (activeTab === "settings") {
                requestLeave({ nextTab: tab.id });
              } else {
                setActiveTab(tab.id);
              }
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === tab.id
                ? "bg-violet-500/20 text-violet-300 border border-violet-500/40"
                : "text-[var(--text-4)] border border-transparent hover:text-[var(--text-2)] hover:bg-white/5"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-xs px-3 py-2">{error}</div>}
      {settingsMessage && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs px-3 py-2">{settingsMessage}</div>}

      {activeTab === "settings" && (
        <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] px-4 py-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-[var(--text-1)]">AI Settings</p>
            <div className="flex gap-2">
              <button
                onClick={handleReloadSettings}
                disabled={savingSettings}
                className="px-2 py-1 rounded text-xs border border-[var(--bd-normal)] text-[var(--text-3)] disabled:opacity-50"
              >
                Reload
              </button>
              <button
                onClick={handleResetDefaults}
                disabled={savingSettings}
                className="px-2 py-1 rounded text-xs border border-amber-500/40 text-amber-300 disabled:opacity-50"
              >
                Default
              </button>
              {isDirty && (
                <button
                  onClick={handleSaveSettings}
                  disabled={savingSettings}
                  className="px-2 py-1 rounded text-xs border border-violet-500/50 text-violet-300 disabled:opacity-50"
                >
                  Save
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="text-xs text-[var(--text-4)]">
              Provider
              <select
                value={settings.ai_provider ?? "local"}
                onChange={(e) => updateField("ai_provider", e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-2 py-1 text-sm text-[var(--text-2)]"
              >
                <option value="local">local</option>
                <option value="anthropic">anthropic</option>
              </select>
            </label>
          </div>

          <div className="space-y-3">
            <FeatureSection
              title="Auto moderation"
              description="Auto approve/reject by confidence thresholds"
              enabled={!!settings.enable_auto_moderation}
              onToggle={(v) => updateField("enable_auto_moderation", v)}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <ThresholdSlider
                  label="Auto confidence threshold"
                  value={settings.confidence_threshold_auto ?? 0.9}
                  onChange={(v) => updateField("confidence_threshold_auto", v)}
                />
                <ThresholdSlider
                  label="Local reject threshold"
                  value={settings.local_reject_threshold ?? 0.78}
                  onChange={(v) => updateField("local_reject_threshold", v)}
                />
                <ThresholdSlider
                  label="Local approve threshold"
                  value={settings.local_approve_threshold ?? 0.35}
                  onChange={(v) => updateField("local_approve_threshold", v)}
                />
              </div>
            </FeatureSection>

          <FeatureSection
            title="Duplicate check"
            description="Detect near-duplicate content before publishing"
            enabled={!!settings.enable_duplicate_check}
            onToggle={(v) => updateField("enable_duplicate_check", v)}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <ThresholdSlider
                label="Duplicate threshold"
                value={settings.duplicate_score_threshold ?? 0.8}
                onChange={(v) => updateField("duplicate_score_threshold", v)}
              />
            </div>
          </FeatureSection>

          <FeatureSection
            title="Sentiment analysis"
            description="Run sentiment scoring on long enough content"
            enabled={!!settings.enable_sentiment_analysis}
            onToggle={(v) => updateField("enable_sentiment_analysis", v)}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="text-xs text-[var(--text-4)]">
                Sentiment min chars
                <input
                  type="number"
                  step="1"
                  value={settings.sentiment_min_chars ?? 100}
                  onChange={(e) => updateField("sentiment_min_chars", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-card)] px-2 py-1 text-sm text-[var(--text-2)]"
                />
              </label>
            </div>
          </FeatureSection>

          <FeatureSection
            title="Summary generation"
            description="Generate short summary for content"
            enabled={!!settings.enable_summary_generation}
            onToggle={(v) => updateField("enable_summary_generation", v)}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="text-xs text-[var(--text-4)]">
                Summary min chars
                <input
                  type="number"
                  step="1"
                  value={settings.summary_min_chars ?? 300}
                  onChange={(e) => updateField("summary_min_chars", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-card)] px-2 py-1 text-sm text-[var(--text-2)]"
                />
              </label>
            </div>
          </FeatureSection>

          <FeatureSection
            title="Tag suggestion"
            description="Suggest tags from content automatically"
            enabled={!!settings.enable_tag_suggestion}
            onToggle={(v) => updateField("enable_tag_suggestion", v)}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="text-xs text-[var(--text-4)]">
                Suggest tags min chars
                <input
                  type="number"
                  step="1"
                  value={settings.suggest_tags_min_chars ?? 100}
                  onChange={(e) => updateField("suggest_tags_min_chars", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-card)] px-2 py-1 text-sm text-[var(--text-2)]"
                />
              </label>
            </div>
          </FeatureSection>

            <label className="text-xs text-[var(--text-4)]">
              Max retries
              <input
                type="number"
                step="1"
                value={settings.max_retries ?? 3}
                onChange={(e) => updateField("max_retries", e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-2 py-1 text-sm text-[var(--text-2)]"
              />
            </label>
          </div>
        </div>
      )}

      {activeTab === "history" && (
        <div className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-card)] px-4 py-4">
          <p className="text-sm font-semibold text-[var(--text-1)] mb-3">AI Moderation History</p>
          {loading ? (
            <div className="text-sm text-[var(--text-5)]">Loading...</div>
          ) : items.length === 0 ? (
            <div className="text-sm text-[var(--text-5)]">No AI results yet</div>
          ) : (
            <div className="space-y-3">
              {items.map((it) => (
                <div key={it.id} className="rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-4 py-3">
                  <p className="text-sm font-semibold text-[var(--text-1)]">{it.title}</p>
                  <p className="text-xs text-[var(--text-4)] mt-1">Status: {it.status || "-"}</p>
                  <p className="text-xs text-[var(--text-4)] mt-1">AI sentiment: {it.aiSentiment || "-"} ({it.aiSentimentScore ?? "-"}) · Duplicate: {it.aiDuplicateScore ?? "-"}</p>
                  <p className="text-xs text-[var(--text-5)] mt-1 line-clamp-2">{it.aiSummary || it.summary || ""}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {leaveModalOpen && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/60 px-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-4">
            <p className="text-sm font-semibold text-[var(--text-1)]">Unsaved changes</p>
            <p className="mt-2 text-sm text-[var(--text-4)]">You have unsaved AI settings. Save before leaving this screen?</p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setLeaveModalOpen(false);
                  setPendingTab(null);
                  setPendingPath("");
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--bd-normal)] text-sm text-[var(--text-3)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDiscardAndLeave}
                className="px-3 py-1.5 rounded-lg border border-red-500/40 text-sm text-red-300"
              >
                Leave without save
              </button>
              <button
                type="button"
                onClick={handleSaveAndLeave}
                disabled={savingSettings}
                className="px-3 py-1.5 rounded-lg border border-violet-500/50 text-sm text-violet-300 disabled:opacity-50"
              >
                Save and leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


