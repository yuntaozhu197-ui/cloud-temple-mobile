import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Download, LockKeyhole, LogOut, MessageCircle, RefreshCw } from "lucide-react";
import "./admin.css";

type CatGameCounts = { started: number; completed: number; shared: number };
type UsageWindow = { today: number; last7Days: number; last30Days: number; trackingSince: number };
type UsageMetrics = UsageWindow & {
  online: number;
  daily: { date: string; players: number }[];
  generatedAt?: number;
  traffic?: UsageWindow & { daily: { date: string; visitors: number }[] };
  catGame?: { today: CatGameCounts; last7Days: CatGameCounts };
};

type DashboardData = {
  metrics: UsageMetrics;
  feedback: {
    entries: { id: string; authorName: string; message: string; createdAt: number }[];
    total: number;
    offset: number;
    limit: number;
  };
  trial: { temporaryRecords: boolean };
};

type Screen = "checking" | "login" | "dashboard" | "disabled" | "unavailable";
type AdminProblem = { error?: string; message?: string };
type AdminResult<T> = { ok: true; data: T; headers: Headers } | { ok: false; status: number; problem: AdminProblem };
const number = new Intl.NumberFormat("zh-CN");
const dateTime = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const DAY_MS = 86_400_000;
const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000;
const REFRESH_INTERVAL_MS = 30_000;
const windows = [
  { label: "近 7 日", days: 7, key: "last7Days" },
  { label: "近 30 日", days: 30, key: "last30Days" },
] as const;
const catGamePhases: { key: keyof CatGameCounts; label: string }[] = [
  { key: "started", label: "开始寻猫" },
  { key: "completed", label: "找到寺猫" },
  { key: "shared", label: "保存或分享" },
];

function beijingDate(timestamp: number) {
  return new Date(timestamp + BEIJING_OFFSET_MS).toISOString().slice(0, 10);
}

function displayCount(value: number | null | undefined) {
  return value == null ? "—" : number.format(value);
}

function WindowCount({ stats, period, timestamp }: { stats?: UsageWindow; period: typeof windows[number]; timestamp: number }) {
  if (!stats || stats.trackingSince > timestamp) return <span aria-label="尚无统计数据">—</span>;
  const startOfToday = Math.floor((timestamp + BEIJING_OFFSET_MS) / DAY_MS) * DAY_MS - BEIJING_OFFSET_MS;
  const periodStart = startOfToday - (period.days - 1) * DAY_MS;
  const partialStart = stats.trackingSince > periodStart ? beijingDate(stats.trackingSince) : null;
  return <>
    <span>{displayCount(stats[period.key])}</span>
    {partialStart && <small>自 <time dateTime={partialStart}>{partialStart.slice(5).replace("-", "/")}</time> 起</small>}
  </>;
}

function UsageStats({ metrics, timestamp }: { metrics: UsageMetrics; timestamp: number }) {
  const { traffic } = metrics;
  const playerStart = beijingDate(metrics.trackingSince);
  const visitorStart = traffic ? beijingDate(traffic.trackingSince) : null;
  const visitorDays = new Map(traffic?.daily.map(day => [day.date, day.visitors]));
  const days = metrics.daily.map(day => ({
    date: day.date,
    visitors: visitorStart && day.date >= visitorStart ? visitorDays.get(day.date) : undefined,
    players: day.date >= playerStart ? day.players : undefined,
  }));
  const peak = Math.max(1, ...days.flatMap(day => [day.visitors ?? 0, day.players ?? 0]));
  const todayEntries = [
    { label: "今日访问浏览器", count: traffic?.today },
    { label: "今日入寺玩家", count: metrics.today },
    { label: "当前在线", count: metrics.online },
  ];

  return <section className="admin-section" aria-labelledby="admin-stats-title">
    <div className="admin-section-heading">
      <h2 id="admin-stats-title">访问与入寺</h2>
      <p className="admin-note">更新于 <time dateTime={new Date(timestamp).toISOString()}>{dateTime.format(timestamp)}</time></p>
    </div>
    <dl className="admin-metrics">
      {todayEntries.map(({ label, count }) => <div key={label}><dt>{label}</dt><dd>{displayCount(count)}</dd></div>)}
    </dl>
    <p className="admin-note">访问按浏览器标识去重，入寺按成功进入寺院的玩家去重，在线统计仍连接的玩家。日期以北京时间为准。</p>
    <table className="admin-periods" aria-label="近期访问与入寺统计">
      <thead><tr><th scope="col">时间</th><th scope="col">访问浏览器</th><th scope="col">入寺玩家</th></tr></thead>
      <tbody>{windows.map(period => <tr key={period.key}>
        <th scope="row">{period.label}</th>
        <td><WindowCount stats={traffic} period={period} timestamp={timestamp} /></td>
        <td><WindowCount stats={metrics} period={period} timestamp={timestamp} /></td>
      </tr>)}</tbody>
    </table>
    <div className="admin-section-heading">
      <h3>近 7 天趋势</h3>
      <div className="admin-chart-legend" aria-hidden="true">
        <span data-series="visitors">访问</span><span data-series="players">入寺</span>
      </div>
    </div>
    <ol className="admin-chart" aria-label="近 7 天每日访问与入寺">
      {days.map(day => {
        const label = day.date.slice(5).replace("-", "/");
        const metricsForDay = [
          { series: "visitors", value: day.visitors },
          { series: "players", value: day.players },
        ];
        const labelForCount = (count: number | undefined) => count === undefined ? "尚无统计数据" : number.format(count);
        return <li key={day.date} aria-label={`${label}，访问 ${labelForCount(day.visitors)}，入寺 ${labelForCount(day.players)}`}>
          <div className="admin-chart-pair" aria-hidden="true">
            {metricsForDay.map(({ series, value }) => <div key={series} data-series={series}>
              <span className="admin-chart-count">{displayCount(value)}</span>
              <span className="admin-chart-track" data-missing={value === undefined}><span style={{ height: `${(value ?? 0) / peak * 100}%` }} /></span>
            </div>)}
          </div>
          <time dateTime={day.date}>{label}</time>
        </li>;
      })}
    </ol>
    <p className="admin-note">{traffic ? `访问自 ${dateTime.format(traffic.trackingSince)} 起记录。` : "访问统计暂不可用。"}入寺自 {dateTime.format(metrics.trackingSince)} 起记录。「—」表示未统计。</p>
  </section>;
}

async function adminRequest<T = unknown>(path: string, signal: AbortSignal, body?: Record<string, string>, read = (response: Response): Promise<T> => response.json()): Promise<AdminResult<T>> {
  const timeout = new AbortController();
  const timer = window.setTimeout(() => timeout.abort(), 12_000);
  const cancel = () => timeout.abort();
  if (signal.aborted) cancel();
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const response = await fetch(path, {
      credentials: "same-origin",
      cache: "no-store",
      signal: timeout.signal,
      ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    if (!response.ok) {
      const problem = await response.json().catch(() => ({}));
      return { ok: false, status: response.status, problem: problem || {} };
    }
    return { ok: true, data: await read(response), headers: response.headers };
  } finally {
    window.clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
  }
}

export default function TempleAdmin() {
  const [screen, setScreen] = useState<Screen>("checking");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshedAt, setRefreshedAt] = useState(0);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const active = useRef<AbortController | null>(null);
  const background = useRef<AbortController | null>(null);
  const feedbackHeading = useRef<HTMLHeadingElement>(null);

  const handleSessionStatus = useCallback((status: number, problem: AdminProblem) => {
    if (status !== 401 && !(status === 503 && problem.error === "admin_disabled")) return false;
    setDashboard(null);
    setScreen(status === 401 ? "login" : "disabled");
    return true;
  }, []);

  const loadDashboard = useCallback(async (offset: number, controller: AbortController, focusFeedback = false) => {
    const result = await adminRequest<DashboardData>(`/api/admin/dashboard?offset=${offset}`, controller.signal);
    if (controller.signal.aborted) return;
    if (!result.ok) {
      if (!handleSessionStatus(result.status, result.problem)) throw new Error();
      return;
    }
    setDashboard(result.data);
    setRefreshedAt(result.data.metrics.generatedAt ?? Date.now());
    setRefreshFailed(false);
    setScreen("dashboard");
    if (focusFeedback) feedbackHeading.current?.focus();
  }, [handleSessionStatus]);

  const refresh = useCallback(async (offset = 0, focusFeedback = false) => {
    if (active.current) return;
    background.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    try {
      await loadDashboard(offset, controller, focusFeedback);
    } catch {
      if (!controller.signal.aborted) {
        setScreen(current => current === "dashboard" ? current : "unavailable");
        setRefreshFailed(true);
      }
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }, [loadDashboard]);

  useEffect(() => {
    void refresh();
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, [refresh]);

  const feedbackOffset = dashboard?.feedback.offset ?? 0;
  useEffect(() => {
    if (screen !== "dashboard") return;
    async function updateInBackground() {
      if (document.visibilityState !== "visible" || active.current || background.current) return;
      const controller = new AbortController();
      background.current = controller;
      try {
        await loadDashboard(feedbackOffset, controller);
      } catch {
        if (!controller.signal.aborted) setRefreshFailed(true);
      } finally {
        if (background.current === controller) background.current = null;
      }
    }
    const timer = window.setInterval(updateInBackground, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", updateInBackground);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", updateInBackground);
      background.current?.abort();
      background.current = null;
    };
  }, [screen, feedbackOffset, loadDashboard]);

  async function changeSession(action: "login" | "logout") {
    if (active.current || (action === "login" && !passcode.trim())) return;
    background.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    const body: Record<string, string> = action === "login" ? { action, passcode: passcode.trim() } : { action };
    setPasscode("");
    try {
      const result = await adminRequest("/api/admin/session", controller.signal, body);
      if (controller.signal.aborted) return;
      if (!result.ok) {
        if (result.status !== 401 && handleSessionStatus(result.status, result.problem)) return;
        setError(typeof result.problem.message === "string" ? result.problem.message : "操作没有完成，请重试。");
        return;
      }
      if (action === "logout") {
        setDashboard(null);
        setScreen("login");
        return;
      }
      try {
        await loadDashboard(0, controller);
      } catch {
        if (!controller.signal.aborted) {
          setScreen("unavailable");
          setError("登录成功，暂时无法读取管理数据。请重试。");
        }
      }
    } catch {
      if (!controller.signal.aborted) setError("连接暂时不可用，请重试。");
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  async function exportBackup() {
    if (active.current) return;
    background.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    try {
      const result = await adminRequest<Blob>("/api/admin/export", controller.signal, undefined, response => response.blob());
      if (controller.signal.aborted) return;
      if (!result.ok) {
        if (!handleSessionStatus(result.status, result.problem)) throw new Error();
        return;
      }
      const filename = result.headers.get("Content-Disposition")?.match(/yunjian-\d{4}-\d{2}-\d{2}\.json/)?.[0];
      const url = URL.createObjectURL(result.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename ?? "yunjian-backup.json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch {
      if (!controller.signal.aborted) setError("备份导出失败，请重试。");
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  if (screen !== "dashboard" || !dashboard) return (
    <main className="temple-admin admin-login" aria-labelledby="admin-title">
      <section className="admin-login-card">
        <a className="admin-home" href="/"><ArrowLeft size={16} aria-hidden="true" />返回云间寺</a>
        <div className="admin-login-mark" aria-hidden="true"><LockKeyhole size={24} strokeWidth={1.6} /></div>
        <h1 id="admin-title">云间寺管理</h1>
        {screen === "checking" && <p role="status">正在检查登录状态…</p>}
        {screen === "disabled" && <p role="status">管理员入口尚未配置。</p>}
        {screen === "unavailable" && <>
          {!error && <p className="admin-note" role="status">暂时无法读取管理数据。</p>}
          <button className="admin-button" type="button" disabled={busy} onClick={() => void refresh()}><RefreshCw size={16} aria-hidden="true" />{busy ? "正在读取…" : "重新读取"}</button>
        </>}
        {screen === "login" && <form className="admin-login-form" onSubmit={event => { event.preventDefault(); void changeSession("login"); }}>
          <label htmlFor="temple-admin-passcode">管理员登录码</label>
          <input id="temple-admin-passcode" type="password" autoComplete="current-password" autoCapitalize="none" spellCheck={false} dir="ltr" value={passcode} onChange={event => setPasscode(event.target.value)} required disabled={busy} />
          <button className="admin-button primary" type="submit" disabled={busy || !passcode.trim()}>{busy ? "正在登录…" : "进入管理页"}</button>
        </form>}
        {error && <p className="admin-error" role="alert">{error}</p>}
      </section>
    </main>
  );

  const { metrics, feedback, trial } = dashboard;
  const { catGame } = metrics;
  const hasPrevious = feedback.offset > 0;
  const hasNext = feedback.offset + feedback.limit < feedback.total;

  return <main className="temple-admin" aria-labelledby="admin-title">
    <div className="admin-shell">
      <header className="admin-heading">
        <div><a className="admin-home" href="/"><ArrowLeft size={16} aria-hidden="true" />返回云间寺</a><h1 id="admin-title">云间寺管理</h1></div>
        <div className="admin-actions">
          <button className="admin-button" type="button" disabled={busy} onClick={() => void refresh(feedback.offset)}><RefreshCw size={16} aria-hidden="true" />{busy ? "处理中…" : "刷新"}</button>
          <button className="admin-button" type="button" disabled={busy} onClick={() => void exportBackup()}><Download size={16} aria-hidden="true" />导出备份</button>
          <button className="admin-button" type="button" disabled={busy} onClick={() => void changeSession("logout")}><LogOut size={16} aria-hidden="true" />退出</button>
        </div>
      </header>
      {error && <p className="admin-error" role="alert">{error}</p>}
      {refreshFailed && <p className="admin-storage-note" role="status">刷新暂未成功，当前显示上次取得的数据。</p>}
      {trial.temporaryRecords && <p className="admin-storage-note">免费实例重启或重新部署时可能清空历史统计和留言。可用「导出备份」保存当前记录。</p>}

      <UsageStats metrics={metrics} timestamp={refreshedAt} />

      {catGame && <section className="admin-section" aria-labelledby="admin-cat-game-title">
        <h2 id="admin-cat-game-title">寻猫试玩</h2>
        <p className="admin-note">按实际操作日期统计，每个时段的每一步按玩家去重。保存分享卡、复制链接和发起分享都计入「保存或分享」。</p>
        <table className="admin-cat-funnel" aria-label="寻猫试玩人数">
          <thead><tr><th scope="col">步骤</th><th scope="col">今日</th><th scope="col">近 7 日</th></tr></thead>
          <tbody>{catGamePhases.map(({ key, label }) => <tr key={key}>
            <th scope="row">{label}</th>
            <td>{number.format(catGame.today[key])}</td>
            <td>{number.format(catGame.last7Days[key])}</td>
          </tr>)}</tbody>
        </table>
      </section>}

      <section className="admin-section" aria-labelledby="admin-feedback-title">
        <div className="admin-section-heading">
          <h2 id="admin-feedback-title" ref={feedbackHeading} tabIndex={-1}><MessageCircle size={20} aria-hidden="true" />玩家留言与建议</h2>
          <p className="admin-note">{number.format(feedback.total)} 条</p>
        </div>
        {feedback.entries.length === 0 ? <p className="admin-empty">{feedback.total ? "这一页没有留言。" : "还没有收到玩家留言。"}</p> : <ul className="admin-feedback">
          {feedback.entries.map(entry => <li key={entry.id}>
            <div className="admin-feedback-meta"><strong>{entry.authorName || "寺友"}</strong><time dateTime={new Date(entry.createdAt).toISOString()}>{dateTime.format(entry.createdAt)}</time></div>
            <p>{entry.message}</p>
          </li>)}
        </ul>}
        {(hasPrevious || hasNext) && <nav className="admin-pagination" aria-label="留言分页">
          <button className="admin-button" type="button" disabled={busy || !hasPrevious} onClick={() => void refresh(Math.max(0, feedback.offset - feedback.limit), true)}><ChevronLeft size={16} aria-hidden="true" />上一页</button>
          <button className="admin-button" type="button" disabled={busy || !hasNext} onClick={() => void refresh(feedback.offset + feedback.limit, true)}>下一页<ChevronRight size={16} aria-hidden="true" /></button>
        </nav>}
      </section>
    </div>
  </main>;
}
