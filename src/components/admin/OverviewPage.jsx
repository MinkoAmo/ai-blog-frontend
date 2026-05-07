import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useLang } from "../../context/LanguageContext";
import {
  getAdminActivityLogs,
  getAdminPostStatistics,
  getAdminUsers,
} from "../../services/adminService";

function timeAgo(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(0, mins)}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function formatAction(log) {
  const action = String(log?.action || "")
    .replace(/_/g, " ")
    .trim();
  if (!action) return "Activity";
  const user = log?.username ? `${log.username}: ` : "";
  return `${user}${action}`;
}

function statusLabel(t, status) {
  const key = String(status || "").toLowerCase();
  const mapped = t(`adminOverview.statuses.${key}`);
  return mapped === `adminOverview.statuses.${key}` ? key : mapped;
}

function publishedCount(stats) {
  const items = Array.isArray(stats?.postsByStatus) ? stats.postsByStatus : [];
  const found = items.find(
    (item) => String(item.status || "").toLowerCase() === "approved",
  );
  return found?.count ?? 0;
}

function toSparkData(stats, usersCount) {
  const byDay = Array.isArray(stats?.postsByDay) ? stats.postsByDay : [];
  const postSeries = byDay.map((d) => Number(d.count || 0));
  const comments = Number(stats?.totalComments || 0);
  const likes = Number(stats?.totalLikes || 0);
  const postsTotal = Number(publishedCount(stats) || 0);
  const safePosts = postSeries.length ? postSeries : [0, 0, 0, 0, 0, 0, postsTotal];

  return {
    users: [0, 0, 0, 0, 0, Math.max(0, usersCount - 2), usersCount],
    posts: safePosts,
    comments: [0, 0, 0, 0, Math.floor(comments * 0.2), Math.floor(comments * 0.6), comments],
    likes: [0, 0, 0, 0, Math.floor(likes * 0.2), Math.floor(likes * 0.6), likes],
  };
}


function PostsByDayChart({ data = [], t }) {
  const list = data.length ? data : [{ date: "-", count: 0 }];
  const max = Math.max(...list.map((d) => Number(d.count || 0)), 1);
  const yTicks = [max, Math.round(max * 0.66), Math.round(max * 0.33), 0];

  return (
    <div className="h-full rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-4 flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-[var(--text-1)]">{t("adminOverview.charts.postsByDay")}</h3>
        <span className="text-[11px] text-[var(--text-5)]">{t("adminOverview.lastRangeLabel")}</span>
      </div>
      <div className="flex h-40 gap-3 mt-auto">
        <div className="w-10 h-32 flex flex-col justify-between text-[10px] text-[var(--text-5)] pt-1">
          {yTicks.map((tick, idx) => (
            <span key={`tick-${idx}`}>{tick}</span>
          ))}
        </div>
        <div className="flex-1 flex items-end gap-3 h-32">
          {list.map((d, idx) => {
            const h = Math.max(8, Math.round((Number(d.count || 0) / max) * 100));
            const label = String(d.date || "").slice(5, 10);
            return (
              <div key={`${d.date}-${idx}`} className="flex-1 flex flex-col items-center gap-1 group">
                <div className="w-full h-24 flex items-end justify-center">
                  <div
                    className="w-12 rounded-md bg-gradient-to-t from-violet-600/60 to-cyan-400/80 border border-violet-400/30 relative"
                    style={{ height: `${h}%` }}
                  >
                    <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-[var(--bd-normal)] bg-[var(--bg-secondary)] px-2 py-1 text-[10px] text-[var(--text-2)] opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">
                      {label}: {d.count || 0} {t("adminOverview.labels.posts")}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] text-[var(--text-5)]">{label || "-"}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatusBreakdown({ stats, t }) {
  const list = Array.isArray(stats?.postsByStatus) ? stats.postsByStatus : [];
  const total = list.reduce((acc, it) => acc + Number(it.count || 0), 0) || 1;
  const colors = ["#22c55e", "#a78bfa", "#f97316", "#ef4444", "#06b6d4", "#eab308"];

  return (
    <div className="h-full rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-4 flex flex-col">
      <h3 className="text-sm font-bold text-[var(--text-1)] mb-3">{t("adminOverview.charts.postStatusMix")}</h3>
      <div className="space-y-2 flex-1">
        {list.length === 0 ? (
          <p className="text-sm text-[var(--text-5)]">{t("adminOverview.states.noData")}</p>
        ) : (
          list.map((it, idx) => {
            const val = Number(it.count || 0);
            const pct = Math.round((val / total) * 100);
            return (
              <div key={`${it.status}-${idx}`} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--text-3)]">{statusLabel(t, it.status)}</span>
                  <span className="text-[var(--text-4)]">{val} ({pct}%)</span>
                </div>
                <div className="h-2 rounded bg-white/5 overflow-hidden">
                  <div
                    className="h-full rounded"
                    style={{ width: `${pct}%`, background: colors[idx % colors.length] }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] px-5 py-4">
      <p className="text-[11px] text-[var(--text-5)]">{label}</p>
      <div className="mt-1">
        <p className="text-3xl font-black text-[var(--text-1)]">{value}</p>
      </div>
    </div>
  );
}

export default function OverviewPage() {
  const { accessToken } = useAuth();
  const { t } = useLang();
  const [rangeMode, setRangeMode] = useState("7d");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    if (!accessToken) return;
    setLoading(true);
    setError("");

    const topLimit = 5;
    let statsOptions = { days: 7, topLimit };
    let logsDays = 7;
    if (rangeMode === "30d") {
      statsOptions = { days: 30, topLimit };
      logsDays = 30;
    } else if (rangeMode === "90d") {
      statsOptions = { days: 90, topLimit };
      logsDays = 90;
    } else if (rangeMode === "custom") {
      const from = fromDate?.trim();
      const to = toDate?.trim();
      if (from && to) {
        statsOptions = {
          fromUtc: `${from}T00:00:00Z`,
          toUtc: `${to}T23:59:59Z`,
          topLimit,
        };
        const diff = Math.ceil(
          (new Date(`${to}T23:59:59Z`) - new Date(`${from}T00:00:00Z`)) /
            (24 * 60 * 60 * 1000),
        );
        logsDays = Number.isFinite(diff) && diff > 0 ? Math.min(diff, 365) : 7;
      }
    }

    Promise.allSettled([
      getAdminUsers(accessToken),
      getAdminPostStatistics(accessToken, statsOptions),
      getAdminActivityLogs(accessToken, { limit: 6, days: logsDays }),
    ])
      .then((results) => {
        if (!mounted) return;

        const [usersResult, statsResult, logsResult] = results;
        const errors = [];

        if (usersResult.status === "fulfilled") {
          setUsers(usersResult.value);
        } else {
          setUsers([]);
          errors.push(usersResult.reason?.message || "users");
        }

        if (statsResult.status === "fulfilled") {
          setStats(statsResult.value);
        } else {
          setStats(null);
          errors.push(statsResult.reason?.message || "statistics");
        }

        if (logsResult.status === "fulfilled") {
          setLogs(logsResult.value);
        } else {
          setLogs([]);
          errors.push(logsResult.reason?.message || "activity logs");
        }

        if (errors.length > 0) {
          setError(errors[0]);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [accessToken, rangeMode, fromDate, toDate]);

  const topPosts = useMemo(() => {
    return Array.isArray(stats?.topPopularPosts) ? stats.topPopularPosts : [];
  }, [stats]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--bd-normal)] bg-[var(--bg-secondary)] p-1">
            {[
              { id: "7d", label: "7D" },
              { id: "30d", label: "30D" },
              { id: "90d", label: "90D" },
              { id: "custom", label: t("adminOverview.filters.custom") },
            ].map((it) => (
              <button
                key={it.id}
                onClick={() => setRangeMode(it.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  rangeMode === it.id
                    ? "bg-gradient-to-r from-violet-500/30 to-cyan-400/20 text-violet-200 border border-violet-400/40 shadow-[0_0_0_1px_rgba(167,139,250,0.2)_inset]"
                    : "text-[var(--text-4)] border border-transparent hover:text-[var(--text-2)] hover:bg-white/5"
                }`}
              >
                {it.label}
              </button>
            ))}
          </div>

          {rangeMode === "custom" && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-violet-400/20 bg-gradient-to-r from-violet-500/10 to-cyan-400/10 px-2 py-2">
              <div className="flex items-center gap-2 rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-card)] px-2.5 py-1.5">
                <span className="text-[10px] uppercase tracking-wide text-[var(--text-5)]">{t("adminOverview.filters.from")}</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="text-xs bg-transparent text-[var(--text-2)] outline-none [color-scheme:dark]"
                />
              </div>
              <span className="text-[var(--text-5)] text-xs">→</span>
              <div className="flex items-center gap-2 rounded-lg border border-[var(--bd-normal)] bg-[var(--bg-card)] px-2.5 py-1.5">
                <span className="text-[10px] uppercase tracking-wide text-[var(--text-5)]">{t("adminOverview.filters.to")}</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="text-xs bg-transparent text-[var(--text-2)] outline-none [color-scheme:dark]"
                />
              </div>
              {(fromDate || toDate) && (
                <button
                  onClick={() => {
                    setFromDate("");
                    setToDate("");
                  }}
                  className="ml-1 rounded-lg border border-[var(--bd-normal)] px-2.5 py-1.5 text-[11px] text-[var(--text-4)] hover:text-[var(--text-2)] hover:bg-white/5"
                >
                  {t("adminOverview.filters.clear")}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-xs px-3 py-2">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label={t("adminOverview.cards.totalUsers")} value={users.length} />
        <StatCard label={t("adminOverview.cards.publishedPosts")} value={publishedCount(stats)} />
        <StatCard label={t("adminOverview.cards.comments")} value={stats?.totalComments ?? 0} />
        <StatCard label={t("adminOverview.cards.totalLikes")} value={stats?.totalLikes ?? 0} />
      </div>

      <div className="grid xl:grid-cols-3 gap-6 items-stretch">
        <div className="xl:col-span-2">
          <PostsByDayChart t={t} data={Array.isArray(stats?.postsByDay) ? stats.postsByDay : []} />
        </div>
        <StatusBreakdown t={t} stats={stats} />
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6">
        <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--bd-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-1)]">
              {t("adminOverview.sections.topPosts")}
            </h2>
            <span className="text-[11px] text-[var(--text-5)]">{t("adminOverview.lastRangeLabel")}</span>
          </div>
          <div className="divide-y divide-[var(--bd-subtle)]">
            {loading ? (
              <div className="px-5 py-8 text-sm text-[var(--text-5)]">{t("adminOverview.states.loading")}</div>
            ) : topPosts.length === 0 ? (
              <div className="px-5 py-8 text-sm text-[var(--text-5)]">{t("adminOverview.states.noData")}</div>
            ) : (
              topPosts.map((post, idx) => (
                <div key={post.postId || idx} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="text-[11px] font-black text-[var(--text-5)] w-4 text-center">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <Link
                      to={post.postId ? `/blog/${post.postId}` : "#"}
                      className="text-[13px] font-semibold text-[var(--text-2)] hover:text-[var(--text-1)] truncate block"
                    >
                      {post.title || t("adminOverview.labels.untitled")}
                    </Link>
                    <p className="text-[11px] text-[var(--text-5)]">
                      {post.authorUsername || "-"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-[var(--text-4)]">
                    <span className="text-rose-400 font-semibold">
                      ♥ {post.likeCount ?? 0}
                    </span>
                    <span>💬 {post.commentCount ?? 0}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--bd-subtle)]">
            <h2 className="text-sm font-bold text-[var(--text-1)]">{t("adminOverview.sections.recentActivity")}</h2>
          </div>
          <div className="p-5 space-y-4">
            {loading ? (
              <p className="text-sm text-[var(--text-5)]">{t("adminOverview.states.loading")}</p>
            ) : logs.length === 0 ? (
              <p className="text-sm text-[var(--text-5)]">{t("adminOverview.states.noActivity")}</p>
            ) : (
              logs.map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-400 mt-1.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm text-[var(--text-2)] leading-snug">
                      {formatAction(item)}
                    </p>
                    <p className="text-xs text-[var(--text-5)] mt-0.5">
                      {timeAgo(item.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
