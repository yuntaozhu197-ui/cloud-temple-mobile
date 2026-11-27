import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Check, Hand, Landmark, RotateCcw, X } from "lucide-react";
import { drawRubbingArtwork, drawRubbingPaper } from "./rubbingArt";
import { RUBBING_LOCATIONS, type RubbingId } from "./rubbingData";
import "./rubbing.css";

const SIZE = 600;
const BRUSH_RADIUS = 48;
const TRACK_RADIUS = 37;
const GRID = 22;
const ACTIVE_START = SIZE * .14;
const ACTIVE_SIZE = SIZE * .72;
const CELL = ACTIVE_SIZE / GRID;
const REQUIRED_CELLS = Math.ceil(GRID * GRID * .66);

type Point = { x: number; y: number };
type PrintState = "archived" | "working" | "complete";

const keyboardRoute = Array.from({ length: 5 }, (_, row) => {
  const columns = row % 2 === 0 ? [0, 1, 2, 3, 4, 5, 6] : [6, 5, 4, 3, 2, 1, 0];
  return columns.map(column => ({ x: (0.14 + column * .12) * SIZE, y: (0.17 + row * .165) * SIZE }));
}).flat();

function makeLayer(size = SIZE) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return canvas.getContext("2d");
}

function preparePaper(canvas: HTMLCanvasElement, id: RubbingId, initiallyFinished: boolean) {
  const output = canvas.getContext("2d");
  const paper = makeLayer();
  const artwork = makeLayer();
  const revealed = makeLayer();
  const mask = makeLayer();
  const brush = makeLayer(2 * BRUSH_RADIUS);
  if (!output || !paper || !artwork || !revealed || !mask || !brush) return null;

  drawRubbingPaper(paper, SIZE, SIZE);
  drawRubbingArtwork(artwork, id, SIZE, SIZE);
  const fade = brush.createRadialGradient(BRUSH_RADIUS, BRUSH_RADIUS, 0, BRUSH_RADIUS, BRUSH_RADIUS, BRUSH_RADIUS);
  fade.addColorStop(0, "#171512");
  fade.addColorStop(.72, "#171512");
  fade.addColorStop(.92, "#17151266");
  fade.addColorStop(1, "#17151200");
  brush.fillStyle = fade;
  brush.fillRect(0, 0, brush.canvas.width, brush.canvas.height);

  const cells = new Uint8Array(GRID * GRID);
  let covered = 0;
  let finished = initiallyFinished;
  let frame = 0;

  function paint() {
    frame = 0;
    output!.drawImage(paper!.canvas, 0, 0);
    if (finished) {
      output!.drawImage(artwork!.canvas, 0, 0);
      return;
    }
    output!.globalAlpha = .13;
    output!.drawImage(artwork!.canvas, 0, 0);
    output!.globalAlpha = 1;
    revealed!.clearRect(0, 0, SIZE, SIZE);
    revealed!.drawImage(artwork!.canvas, 0, 0);
    revealed!.globalCompositeOperation = "destination-in";
    revealed!.drawImage(mask!.canvas, 0, 0);
    revealed!.globalCompositeOperation = "source-over";
    output!.drawImage(revealed!.canvas, 0, 0);
  }

  function dab(x: number, y: number) {
    mask!.drawImage(brush!.canvas, x - BRUSH_RADIUS, y - BRUSH_RADIUS);
    const minColumn = Math.max(0, Math.floor((x - TRACK_RADIUS - ACTIVE_START) / CELL));
    const maxColumn = Math.min(GRID - 1, Math.floor((x + TRACK_RADIUS - ACTIVE_START) / CELL));
    const minRow = Math.max(0, Math.floor((y - TRACK_RADIUS - ACTIVE_START) / CELL));
    const maxRow = Math.min(GRID - 1, Math.floor((y + TRACK_RADIUS - ACTIVE_START) / CELL));
    for (let row = minRow; row <= maxRow; row++) {
      const dy = ACTIVE_START + (row + .5) * CELL - y;
      for (let column = minColumn; column <= maxColumn; column++) {
        const index = row * GRID + column;
        const dx = ACTIVE_START + (column + .5) * CELL - x;
        if (!cells[index] && dx * dx + dy * dy <= TRACK_RADIUS * TRACK_RADIUS) {
          cells[index] = 1;
          covered++;
        }
      }
    }
  }

  function stroke(from: Point | null, to: Point) {
    if (finished) return 100;
    if (!from) dab(to.x, to.y);
    else {
      const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (BRUSH_RADIUS * .36));
      for (let step = 1; step <= steps; step++) {
        const portion = step / steps;
        dab(from.x + (to.x - from.x) * portion, from.y + (to.y - from.y) * portion);
      }
    }
    if (covered >= REQUIRED_CELLS) finished = true;
    if (!frame) frame = requestAnimationFrame(paint);
    return Math.min(100, Math.floor(covered / REQUIRED_CELLS * 100));
  }

  function reset() {
    mask!.clearRect(0, 0, SIZE, SIZE);
    cells.fill(0);
    covered = 0;
    finished = false;
    if (frame) cancelAnimationFrame(frame);
    paint();
  }

  paint();
  return { stroke, reset, dispose: () => { if (frame) cancelAnimationFrame(frame); } };
}

function paperPoint(client: Pick<PointerEvent, "clientX" | "clientY">, bounds: DOMRect): Point {
  const clamp = (coordinate: number) => Math.max(0, Math.min(SIZE, coordinate));
  return {
    x: clamp((client.clientX - bounds.left) / bounds.width * SIZE),
    y: clamp((client.clientY - bounds.top) / bounds.height * SIZE),
  };
}

type Props = {
  id: RubbingId;
  alreadyCollected: boolean;
  onCollect: () => void;
  onClose: () => void;
};

export default function TempleRubbing(props: Props) {
  return <RubbingSheet key={props.id} {...props} />;
}

function RubbingSheet({ id, alreadyCollected, onCollect, onClose }: Props) {
  const location = RUBBING_LOCATIONS[id];
  const [state, setState] = useState<PrintState>(alreadyCollected ? "archived" : "working");
  const [progress, setProgress] = useState(alreadyCollected ? 100 : 0);
  const [unavailable, setUnavailable] = useState(false);
  const [dragging, setDragging] = useState(false);
  const titleId = useId();
  const instructionId = useId();
  const panel = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const assistant = useRef<HTMLButtonElement>(null);
  const finishedNote = useRef<HTMLParagraphElement>(null);
  const engine = useRef<ReturnType<typeof preparePaper>>(null);
  const activePointer = useRef<{ id: number; previous: Point } | null>(null);
  const keyboardPath = useRef(0);
  const lastKeyRub = useRef(-Infinity);
  const keepFocusOnFinish = useRef(false);
  const operationDone = useRef(false);

  useEffect(() => {
    const earlier = document.activeElement;
    close.current?.focus({ preventScroll: true });
    const board = canvas.current;
    const drawing = board ? preparePaper(board, id, alreadyCollected) : null;
    engine.current = drawing;
    setUnavailable(!drawing);
    return () => {
      drawing?.dispose();
      engine.current = null;
      if (earlier instanceof HTMLElement && earlier.isConnected) earlier.focus({ preventScroll: true });
    };
  }, [id, alreadyCollected]);

  useEffect(() => {
    if (state === "complete" && keepFocusOnFinish.current) finishedNote.current?.focus({ preventScroll: true });
  }, [state]);

  function rub(from: Point | null, to: Point) {
    const result = engine.current?.stroke(from, to) ?? 0;
    setProgress(result);
    if (result === 100) {
      activePointer.current = null;
      setDragging(false);
      keepFocusOnFinish.current = document.activeElement === assistant.current;
      setState("complete");
    }
  }

  function startStroke(event: PointerEvent<HTMLCanvasElement>) {
    if (state !== "working" || unavailable || activePointer.current || event.button !== 0) return;
    const point = paperPoint(event, event.currentTarget.getBoundingClientRect());
    event.currentTarget.setPointerCapture(event.pointerId);
    activePointer.current = { id: event.pointerId, previous: point };
    setDragging(true);
    rub(null, point);
  }

  function moveStroke(event: PointerEvent<HTMLCanvasElement>) {
    const pointer = activePointer.current;
    if (pointer?.id !== event.pointerId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const samples = event.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const sample of [...samples, event]) {
      if (!activePointer.current) break;
      const point = paperPoint(sample, bounds);
      rub(pointer.previous, point);
      pointer.previous = point;
    }
  }

  function finishStroke(event: PointerEvent<HTMLCanvasElement>) {
    const pointer = activePointer.current;
    if (pointer?.id !== event.pointerId) return;
    if (event.type === "pointerup") rub(pointer.previous, paperPoint(event, event.currentTarget.getBoundingClientRect()));
    activePointer.current = null;
    setDragging(false);
  }

  function assistedRub() {
    if (state !== "working" || unavailable || keyboardPath.current >= keyboardRoute.length) return;
    const step = keyboardPath.current++;
    const previous = step === 0 ? null : keyboardRoute[step - 1];
    rub(previous, keyboardRoute[step]);
  }

  function handleAssistKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    const now = performance.now();
    if (event.repeat && now - lastKeyRub.current < 140) return;
    lastKeyRub.current = now;
    assistedRub();
  }

  function handleModalKey(event: KeyboardEvent<HTMLElement>) {
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const targets = panel.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
    if (!targets?.length) return;
    const first = targets[0];
    const last = targets[targets.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }

  function retry() {
    engine.current?.reset();
    keyboardPath.current = 0;
    keepFocusOnFinish.current = false;
    setProgress(0);
    setState("working");
  }

  function collect() {
    if (operationDone.current || state !== "complete") return;
    operationDone.current = true;
    if (alreadyCollected) onClose();
    else onCollect();
  }

  const working = state === "working";
  return createPortal(<div className="temple-rub-overlay">
    <section className="temple-rub-panel" ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={instructionId} onKeyDown={handleModalKey}>
      <header className="temple-rub-header">
        <div className="temple-rub-heading">
          <span><Landmark size={15} aria-hidden="true" />山门拓印 · {location.name}</span>
          <h2 id={titleId}>{location.title}</h2>
        </div>
        <button className="temple-rub-close" type="button" ref={close} aria-label="关闭拓印" onClick={onClose}><X size={21} aria-hidden="true" /></button>
      </header>

      <div className="temple-rub-paper" data-print={state} data-rubbing={dragging}>
        <canvas
          width={SIZE}
          height={SIZE}
          ref={canvas}
          role="img"
          aria-label={`${location.title}拓片`}
          aria-describedby={instructionId}
          onPointerDown={startStroke}
          onPointerMove={moveStroke}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          onLostPointerCapture={finishStroke}
        />
      </div>

      <div className="temple-rub-controls">
        {working && <>
          <p id={instructionId}>{unavailable ? "拓印纸暂时无法显示，请重新打开后再试。" : "在纸上来回擦动，刻纹会慢慢显出来。"}</p>
          <div className="temple-rub-progress">
            <progress aria-label="拓印完成度" max={100} value={progress} />
            <span aria-hidden="true">{progress}%</span>
          </div>
          <button type="button" className="temple-rub-secondary" disabled={unavailable} ref={assistant}
            onKeyDown={handleAssistKey} onClick={assistedRub} aria-label="辅助拓印，可连续点击或按住空格键">
            <Hand size={17} aria-hidden="true" />辅助拓印
          </button>
        </>}
        {!working && <>
          <p id={instructionId} className="temple-rub-finish" ref={finishedNote} tabIndex={-1} role="status">
            <Check size={17} aria-hidden="true" />{state === "archived" ? "已收入拓印册" : "拓片完成"}
          </p>
          <p className="temple-rub-description">{location.description}</p>
          {state === "archived"
            ? <button type="button" className="temple-rub-secondary" disabled={unavailable} onClick={retry}><RotateCcw size={17} aria-hidden="true" />再拓一张</button>
            : <button type="button" className="temple-rub-primary" onClick={collect}><BookOpen size={17} aria-hidden="true" />{alreadyCollected ? "收好拓片" : "收入拓印册"}</button>}
        </>}
      </div>
    </section>
  </div>, document.body);
}
