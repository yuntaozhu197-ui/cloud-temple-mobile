import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Check, Flame, Flower2, RotateCcw, X } from "lucide-react";
import "./passing-lamps.css";

type BlessingId = "rest" | "steady" | "gentle" | "peace";
type Preset = { id: BlessingId; text: string };
type Offer = { id: string; blessingId: BlessingId; createdAt: number };
type Lamp = Offer & { litAt: number | null; flowerAt: number | null };
type Snapshot = {
  day: string;
  presets: Preset[];
  canLeave: boolean;
  canLight: boolean;
  offer: Offer | null;
  sent: Lamp[];
  received: Lamp[];
  trial: { temporaryRecords: boolean };
};
type Action = { action: "leave"; blessingId: BlessingId; requestId?: string } | { action: "light" | "flower"; lampId: string };

class RequestFailure extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function requestPassingLamps(playerId: string, signal: AbortSignal, action?: Action): Promise<Snapshot> {
  const response = await fetch("/api/passing-lamps", {
    method: action ? "POST" : "GET",
    cache: "no-store",
    credentials: "same-origin",
    headers: action ? { "Content-Type": "application/json", "X-Temple-User": playerId } : { "X-Temple-User": playerId },
    body: action ? JSON.stringify(action) : undefined,
    signal,
  });
  const data = await response.json().catch(() => null) as (Snapshot & { message?: string }) | null;
  if (!response.ok) throw new RequestFailure(data?.message ?? "灯台暂时连不上，请重试。", response.status);
  if (!data || !Array.isArray(data.presets) || !Array.isArray(data.sent) || !Array.isArray(data.received)) {
    throw new Error("暂时读不到灯台的记录，请重试。");
  }
  return data;
}

const when = new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", month: "numeric", day: "numeric" });
const success = {
  leave: "你的灯已留在案上，等下一位寺友。",
  light: "你点亮了寺友留下的灯。",
  flower: "小花已经回赠。",
};

function LampArt({ lit }: { lit: boolean }) {
  return <span className="passing-lamp-art" data-lit={lit} aria-hidden="true">
    <span className="passing-lamp-arch" />
    <span className="passing-lamp-glow" />
    <span className="passing-lamp-flame" />
    <span className="passing-lamp-wick" />
    <span className="passing-lamp-cup" />
    <span className="passing-lamp-pedestal" />
    <span className="passing-lamp-foot" />
  </span>;
}

function IncomingLamp({ snapshot, busy, onAction }: {
  snapshot: Snapshot | null;
  busy: string | null;
  onAction: (action: Action) => void;
}) {
  const offer = snapshot?.offer;
  const recent = snapshot?.received[0];
  const received = offer ? null : recent;
  const lamp = offer ?? received;
  const text = snapshot?.presets.find(preset => preset.id === lamp?.blessingId)?.text;
  const lit = Boolean(received?.litAt);
  const flowerSent = Boolean(received?.flowerAt);

  return <section className="passing-lamp-incoming" aria-label="寺友来灯">
    <div className="passing-lamp-stage" data-lit={lit}>
      <LampArt lit={lit} />
      <div className="passing-lamp-stage-copy">
        <h3>{lamp ? "寺友留下的灯" : snapshot ? "暂无来灯" : "寺友来灯"}</h3>
        {lamp && text
          ? <blockquote>{text}</blockquote>
          : <p>{snapshot ? "灯案上暂时没有可点亮的来灯。" : busy === "load" ? "正在查看灯案…" : "灯台暂时未能打开。"}</p>}
        {lit && <span className="passing-lamp-mark"><Check size={13} aria-hidden="true" />你已点亮</span>}
      </div>
    </div>
    {offer && snapshot?.canLight && <button className="passing-lamp-primary" type="button" disabled={busy !== null}
      onClick={() => onAction({ action: "light", lampId: offer.id })}>
      <Flame size={18} aria-hidden="true" />{busy === `light:${offer.id}` ? "正在点亮…" : "点亮这盏灯"}
    </button>}
    {received && !flowerSent && <button className="passing-lamp-secondary" type="button" disabled={busy !== null}
      onClick={() => onAction({ action: "flower", lampId: received.id })}>
      <Flower2 size={18} aria-hidden="true" />{busy === `flower:${received.id}` ? "正在回赠…" : "回赠一朵花"}
    </button>}
    {received && flowerSent && <p className="passing-lamp-returned"><Flower2 size={16} aria-hidden="true" />已回赠一朵花</p>}
  </section>;
}

function Receipt({ lamp, presets, received = false, busy, onFlower }: {
  lamp: Lamp;
  presets: Preset[];
  received?: boolean;
  busy: string | null;
  onFlower?: () => void;
}) {
  const text = presets.find(preset => preset.id === lamp.blessingId)?.text;
  const status = lamp.flowerAt ? received ? "已点亮 · 已回赠一朵花" : "已点亮 · 收到一朵小花"
    : lamp.litAt ? "已点亮" : "等下一位寺友点亮";
  const Icon = lamp.flowerAt ? Flower2 : lamp.litAt ? Check : Flame;
  return <article className="passing-lamp-receipt" data-flower={Boolean(lamp.flowerAt)}>
    <span className="passing-lamp-receipt-icon"><Icon size={17} aria-hidden="true" /></span>
    <div>
      <p>{text}</p>
      <span>{status} · {when.format(lamp.createdAt)}</span>
      {received && !lamp.flowerAt && onFlower && <button className="passing-lamp-secondary" type="button" disabled={busy !== null} onClick={onFlower}>
        <Flower2 size={16} aria-hidden="true" />{busy === `flower:${lamp.id}` ? "正在回赠…" : "回赠一朵花"}
      </button>}
    </div>
  </article>;
}

export default function TemplePassingLamps({ playerId, onClose }: { playerId: string; onClose: () => void }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [blessing, setBlessing] = useState<BlessingId | null>(null);
  const [busy, setBusy] = useState<string | null>("load");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const controlsId = useId();
  const titleId = useId();
  const panel = useRef<HTMLElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const operation = useRef<AbortController | null>(null);
  const leaveIntent = useRef<{ blessingId: BlessingId; requestId?: string } | null>(null);
  const latest = useRef({ playerId, onClose });
  latest.current = { playerId, onClose };

  async function run(action?: Action) {
    if (operation.current) return;
    const controller = new AbortController();
    operation.current = controller;
    const actor = latest.current.playerId;
    const timeout = window.setTimeout(() => controller.abort(), 12_000);
    setBusy(action ? action.action === "leave" ? "leave" : `${action.action}:${action.lampId}` : "load");
    setError("");
    setStatus("");

    try {
      const result = await requestPassingLamps(actor, controller.signal, action);
      if (operation.current !== controller) return;
      setSnapshot(result);
      if (action?.action === "leave") leaveIntent.current = null;
      if (action) setStatus(success[action.action]);
    } catch (failure) {
      if (operation.current !== controller) return;
      const message = controller.signal.aborted ? "连接超时，重新查看灯台可确认上次操作。"
        : failure instanceof Error && !(failure instanceof TypeError) ? failure.message : "刚刚没有连上寺院，请重试。";
      if (failure instanceof RequestFailure && failure.status === 409) {
        try {
          const fresh = await requestPassingLamps(actor, controller.signal);
          if (operation.current === controller) setSnapshot(fresh);
        } catch { /* The prior state can be manually refreshed. */ }
      }
      if (operation.current === controller) setError(message);
    } finally {
      window.clearTimeout(timeout);
      if (operation.current === controller) {
        operation.current = null;
        setBusy(null);
      }
    }
  }

  useEffect(() => {
    setSnapshot(null);
    setBlessing(null);
    leaveIntent.current = null;
    void run();
    return () => {
      operation.current?.abort();
      operation.current = null;
    };
  }, [playerId]);

  useEffect(() => {
    const previous = document.activeElement;
    close.current?.focus({ preventScroll: true });
    document.addEventListener("keydown", trapKeys, true);
    return () => {
      document.removeEventListener("keydown", trapKeys, true);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  function trapKeys(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      latest.current.onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const controls = Array.from(panel.current?.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled), summary") ?? [])
      .filter(control => control.getClientRects().length > 0)
      .filter(control => !(control instanceof HTMLInputElement) || control.type !== "radio" || control.checked);
    if (!controls.length) return;
    const first = controls[0], last = controls[controls.length - 1];
    if (!panel.current?.contains(document.activeElement)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }

  const currentPreset = snapshot?.presets.find(preset => preset.id === blessing) ?? snapshot?.presets[0];
  const own = snapshot?.sent[0];
  const olderSent = snapshot?.sent.slice(1) ?? [];
  const olderReceived = snapshot?.received.slice(snapshot.offer ? 0 : 1) ?? [];
  function leave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentPreset || !snapshot?.canLeave || operation.current) return;
    if (leaveIntent.current?.blessingId !== currentPreset.id) {
      leaveIntent.current = { blessingId: currentPreset.id, requestId: globalThis.crypto?.randomUUID?.() };
    }
    void run({ action: "leave", ...leaveIntent.current });
  }

  return createPortal(<div className="passing-lamp-overlay" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="passing-lamp-panel" ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <header className="passing-lamp-header">
        <div><h2 id={titleId}>留盏灯给下一位</h2><p>匿名留灯，等下一位寺友点亮。</p></div>
        <button type="button" className="passing-lamp-close" aria-label="关闭留灯" onClick={onClose} ref={close}><X size={21} aria-hidden="true" /></button>
      </header>

      <IncomingLamp snapshot={snapshot} busy={busy} onAction={action => void run(action)} />

      {status && <p className="passing-lamp-feedback" role="status"><Check size={16} aria-hidden="true" />{status}</p>}
      {error && <div className="passing-lamp-error" role="alert">
        <p>{error}</p>
        <button className="passing-lamp-secondary" type="button" disabled={busy !== null} onClick={() => void run()}>
          <RotateCcw size={15} aria-hidden="true" />重新查看灯台
        </button>
      </div>}

      {snapshot?.canLeave && <form className="passing-lamp-form" onSubmit={leave}>
        <fieldset disabled={busy !== null}>
          <legend>选一句祝福</legend>
          <div className="passing-lamp-presets">
            {snapshot.presets.map(preset => <label key={preset.id} className="passing-lamp-choice">
              <input type="radio" name={controlsId} value={preset.id} checked={currentPreset?.id === preset.id} onChange={() => setBlessing(preset.id)} />
              <span>{preset.text}</span>
            </label>)}
          </div>
        </fieldset>
        <button type="submit" className="passing-lamp-primary" disabled={busy !== null || !currentPreset}>
          <Flame size={18} aria-hidden="true" />{busy === "leave" ? "正在留灯…" : "留灯"}
        </button>
      </form>}

      {snapshot && own && <section className="passing-lamp-sent" aria-label="我留下的灯">
        <div className="passing-lamp-sent-header">
          <h3>我留下的灯</h3>
          <button type="button" className="passing-lamp-refresh" onClick={() => void run()} disabled={busy !== null}>
            <RotateCcw size={14} aria-hidden="true" />{busy === "load" ? "正在查找回音…" : "刷新回音"}
          </button>
        </div>
        <Receipt lamp={own} presets={snapshot.presets} busy={busy} />
        {!snapshot.canLeave && own.litAt !== null && <p className="passing-lamp-quiet">今天已留过灯，明天可以再留一盏。</p>}
      </section>}

      {snapshot && (olderReceived.length > 0 || olderSent.length > 0) && <details className="passing-lamp-history">
        <summary>最近往来</summary>
        {olderReceived.length > 0 && <section aria-label="以往收到的灯"><h3>收到的灯</h3>
          {olderReceived.map(lamp => <Receipt key={lamp.id} lamp={lamp} presets={snapshot.presets} busy={busy} received
            onFlower={() => void run({ action: "flower", lampId: lamp.id })} />)}
        </section>}
        {olderSent.length > 0 && <section aria-label="以往留下的灯"><h3>留下的灯</h3>
          {olderSent.map(lamp => <Receipt key={lamp.id} lamp={lamp} presets={snapshot.presets} busy={busy} />)}
        </section>}
      </details>}

      {snapshot?.trial.temporaryRecords && <p className="passing-lamp-quiet">免费试用期间，服务重启后记录可能清除。</p>}
    </section>
  </div>, document.body);
}
