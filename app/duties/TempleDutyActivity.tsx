import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { Check, Droplets, Fish, Leaf, Sprout, X } from "lucide-react";
import { createDutyScene, DUTY_HEIGHT, DUTY_TOTALS, DUTY_WIDTH, type DutyActivityId, type DutyPoint } from "./dutyScene";
import "./duty-activity.css";

const ACTIVITY = {
  sweep: {
    title: "扫石阶落叶", icon: Leaf, action: "扫一处", progress: "已清扫",
    instruction: "按住画面拖动扫帚，扫过石阶上的落叶。",
    complete: "落叶都扫净了，古石阶露出了原来的颜色。",
  },
  water: {
    title: "给花坛浇水", icon: Droplets, action: "给一株浇水", progress: "已浇水",
    instruction: "按住一个花苞，等花开了再浇下一株。",
    complete: "四株花都开了，花坛添了几分颜色。",
  },
  feed: {
    title: "喂锦鲤", icon: Fish, action: "撒一把鱼粮", progress: "已喂食",
    instruction: "轻点池面撒下鱼粮，等锦鲤游来再喂。",
    complete: "锦鲤吃饱了，正慢慢游回荷叶下面。",
  },
} as const;

type Props = { id: DutyActivityId; onComplete: () => void; onClose: () => void };

export default function TempleDutyActivity(props: Props) {
  return <DutyActivityBoard key={props.id} {...props} />;
}

function DutyActivityBoard({ id, onComplete, onClose }: Props) {
  const activity = ACTIVITY[id];
  const Icon = activity.icon;
  const total = DUTY_TOTALS[id];
  const titleId = useId();
  const instructionId = useId();
  const panel = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const finishButton = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof createDutyScene>>(null);
  const pointer = useRef<{ id: number; previous: DutyPoint } | null>(null);
  const completed = useRef(false);
  const keyboardAction = useRef(false);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const previousFocus = document.activeElement;
    closeButton.current?.focus({ preventScroll: true });
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stage = canvas.current;
    const scene = stage ? createDutyScene(stage, id, reducedMotion, setProgress, () => setReady(true)) : null;
    engine.current = scene;
    setUnavailable(!scene);
    return () => {
      scene?.dispose();
      engine.current = null;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [id]);

  useEffect(() => {
    if (ready && keyboardAction.current) finishButton.current?.focus({ preventScroll: true });
  }, [ready]);

  function canvasPoint(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * DUTY_WIDTH / rect.width, y: (event.clientY - rect.top) * DUTY_HEIGHT / rect.height };
  }

  function beginAction(event: PointerEvent<HTMLCanvasElement>) {
    const scene = engine.current;
    if (!scene || pointer.current || progress >= total || event.button !== 0) return;
    keyboardAction.current = false;
    const point = canvasPoint(event);
    if (id === "feed") { scene.feed(point); return; }
    pointer.current = { id: event.pointerId, previous: point };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (id === "water") scene.water(point);
    else scene.pointer(point);
  }

  function continueAction(event: PointerEvent<HTMLCanvasElement>) {
    if (pointer.current?.id !== event.pointerId || !engine.current || ready) return;
    const point = canvasPoint(event);
    if (id === "water") engine.current.water(point);
    else {
      const previous = pointer.current.previous;
      if (Math.hypot(point.x - previous.x, point.y - previous.y) < 5) return;
      engine.current.sweep(previous, point);
    }
    pointer.current.previous = point;
  }

  function endAction(event: PointerEvent<HTMLCanvasElement>) {
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null;
    if (id === "water") engine.current?.water(null);
    else engine.current?.pointer(null);
  }

  function trapFocus(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const buttons = [...(panel.current?.querySelectorAll<HTMLButtonElement>("button:not([disabled])") ?? [])];
    if (!buttons.length) return;
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.shiftKey && (document.activeElement === first || !buttons.includes(document.activeElement as HTMLButtonElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !buttons.includes(document.activeElement as HTMLButtonElement))) {
      event.preventDefault();
      first.focus();
    }
  }

  function complete() {
    if (!ready || completed.current) return;
    completed.current = true;
    onComplete();
  }

  return createPortal(
    <div className="duty-activity-overlay">
      <section ref={panel} className="duty-activity-card" data-duty={id} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={instructionId} onKeyDown={trapFocus}>
        <header className="duty-activity-header">
          <span className="duty-activity-emblem" aria-hidden="true"><Icon size={20} /></span>
          <div>
            <span className="duty-activity-kicker">寺里小当值</span>
            <h2 id={titleId}>{activity.title}</h2>
          </div>
          <button className="duty-activity-close" ref={closeButton} type="button" aria-label="返回寺院" onClick={onClose}><X size={21} aria-hidden="true" /></button>
        </header>
        <p id={instructionId} className="duty-activity-instruction">{unavailable ? "画面暂时无法打开，可以返回寺院再试。" : activity.instruction}</p>
        <div className="duty-activity-stage" data-finished={ready}>
          <canvas ref={canvas} width={DUTY_WIDTH} height={DUTY_HEIGHT} aria-hidden="true"
            onPointerDown={beginAction} onPointerMove={continueAction} onPointerUp={endAction}
            onPointerCancel={endAction} onLostPointerCapture={endAction} />
        </div>
        <div className="duty-activity-progress">
          <span className="duty-activity-steps" aria-hidden="true">
            {Array.from({ length: total }, (_, index) => <span key={index} data-filled={index < progress} />)}
          </span>
          <span role="status">{activity.progress} {progress}/{total}</span>
        </div>
        <footer className="duty-activity-footer">
          {ready ? <>
            <p className="duty-activity-done"><Sprout size={17} aria-hidden="true" />{activity.complete}</p>
            <button ref={finishButton} className="duty-activity-confirm" type="button" onClick={complete}><Check size={18} aria-hidden="true" />完成当值</button>
          </> : <button className="duty-activity-assist" type="button" disabled={unavailable || progress >= total} onClick={event => {
            keyboardAction.current = event.detail === 0;
            engine.current?.assist();
          }}><Icon size={17} aria-hidden="true" />{activity.action}</button>}
        </footer>
      </section>
    </div>,
    document.body,
  );
}
