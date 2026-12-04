import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, SkipForward } from "lucide-react";
import { LAMP_ART_SIZE, paintCloudLotus, paintRelicGlyph } from "./ultraOddityArt";
import "./ultra-oddity.css";

export function UltraOddityArt({ className, locked = false }: { className?: string; locked?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvas.current) paintCloudLotus(canvas.current, locked);
  }, [locked]);
  return <canvas
    ref={canvas}
    className={["odd-ultra-art", className].filter(Boolean).join(" ")}
    width={LAMP_ART_SIZE.width * 2}
    height={LAMP_ART_SIZE.height * 2}
    aria-hidden="true"
  />;
}

const relics = [
  { x: 24, y: 24, hue: "#e3ab6b" },
  { x: 50, y: 13, hue: "#fce7a7" },
  { x: 77, y: 24, hue: "#b7b6f4" },
  { x: 79, y: 65, hue: "#a8e6bf" },
  { x: 50, y: 80, hue: "#d6eef8" },
  { x: 21, y: 65, hue: "#e8b7da" },
] as const;

function RelicEcho({ index }: { index: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const relic = relics[index];
  useEffect(() => {
    if (canvas.current) paintRelicGlyph(canvas.current, index);
  }, [index]);
  return <span
    className="odd-ultra-relic"
    style={{
      "--relic-x": `${relic.x}%`,
      "--relic-y": `${relic.y}%`,
      "--relic-hue": relic.hue,
      "--relic-delay": `${110 + index * 70}ms`,
    } as CSSProperties}
  >
    <canvas ref={canvas} width={56} height={56} />
  </span>;
}

const particles = Array.from({ length: 30 }, (_, i) => {
  const angle = i * 2.39996;
  const distance = 16 + i % 7 * 4.2;
  return {
    x: 50 + Math.cos(angle) * (distance + (i % 2) * 10),
    y: 55 + Math.sin(angle) * distance * .87,
    size: 2 + i % 4,
    delay: i % 7 * 36,
    color: relics[i % relics.length].hue,
  };
});

const chapter = [
  { label: "六奇归位", line: "松心、月冠、琉璃、莲星、银瓣、灵花依次亮起。" },
  { label: "星纹汇聚", line: "六道星光汇入莲座。" },
  { label: "莲灯初燃", line: "云纹化作灯焰，照亮一整座山。" },
] as const;

const reducedMotion = "(prefers-reduced-motion: reduce)";
const revealAt = 4700;

export function UltraOddityReveal({ onCollect, claimed = false, busy = false }: {
  onCollect: () => void | Promise<void>;
  claimed?: boolean;
  busy?: boolean;
}) {
  const [animated, setAnimated] = useState(() => !window.matchMedia(reducedMotion).matches);
  const [step, setStep] = useState(() => animated ? 0 : chapter.length);
  const [taking, setTaking] = useState(false);
  const [error, setError] = useState(false);
  const action = useRef<HTMLButtonElement>(null);
  const restoreActionFocus = useRef(false);
  const claimInFlight = useRef(false);
  const current = chapter[step];

  function skip() {
    restoreActionFocus.current = action.current === document.activeElement;
    setAnimated(false);
    setStep(chapter.length);
  }

  useEffect(() => {
    if (!animated) return;
    const motion = window.matchMedia(reducedMotion);
    const handleMotion = () => { if (motion.matches) skip(); };
    const timers = [
      window.setTimeout(() => setStep(1), 1650),
      window.setTimeout(() => setStep(2), 2980),
      window.setTimeout(() => {
        restoreActionFocus.current = action.current === document.activeElement;
        setStep(chapter.length);
      }, revealAt),
    ];
    motion.addEventListener("change", handleMotion);
    return () => {
      timers.forEach(timer => window.clearTimeout(timer));
      motion.removeEventListener("change", handleMotion);
    };
  }, [animated]);

  useEffect(() => {
    if (!current && restoreActionFocus.current) action.current?.focus({ preventScroll: true });
  }, [current]);

  async function collect() {
    if (claimInFlight.current || claimed || busy) return;
    claimInFlight.current = true;
    setTaking(true);
    setError(false);
    try {
      await onCollect();
    } catch {
      setError(true);
    } finally {
      claimInFlight.current = false;
      setTaking(false);
    }
  }

  return <div className="odd-ultra-reveal">
    <div className="odd-ultra-stage" data-cinematic={animated} aria-hidden="true">
      <div className="odd-ultra-starry" />
      <div className="odd-ultra-mountains" />
      <div className="odd-ultra-map" />
      <div className="odd-ultra-skyline" />
      <div className="odd-ultra-orbit" />
      <div className="odd-ultra-aureole" />
      {animated && <>
        <div className="odd-ultra-airwave" />
        <div className="odd-ultra-beam" />
        <div className="odd-ultra-echoes">{relics.map((_, i) => <RelicEcho key={i} index={i} />)}</div>
        <div className="odd-ultra-bloom">
          {Array.from({ length: 9 }, (_, i) => <i key={i} style={{ "--petal-turn": `${-76 + i * 19}deg`, "--petal-rise": `${100 - Math.abs(4 - i) * 11}%`, "--petal-delay": `${Math.abs(4 - i) * 55}ms` } as CSSProperties} />)}
        </div>
        {particles.map((spark, i) => <i
          className="odd-ultra-spark"
          key={i}
          style={{
            "--spark-x": `${spark.x.toFixed(2)}%`,
            "--spark-y": `${spark.y.toFixed(2)}%`,
            "--spark-size": `${spark.size}px`,
            "--spark-delay": `${spark.delay}ms`,
            "--spark-color": spark.color,
          } as CSSProperties}
        />)}
        <div className="odd-ultra-sweep" />
      </>}
      <UltraOddityArt className="odd-ultra-centerpiece" />
    </div>
    {current ? <>
      <div className="odd-ultra-telling" role="status">
        <strong>{current.label}</strong>
        <p>{current.line}</p>
      </div>
      <button ref={action} type="button" className="odd-button odd-ultra-skip" onClick={skip}>
        <SkipForward size={16} aria-hidden="true" />跳过动画
      </button>
    </> : <>
      <div className="odd-ultra-telling" role="status">
        <strong className="odd-ultra-quality">超稀有</strong>
        <p>六件传说的光，汇成一盏能照见云海的莲灯。</p>
      </div>
      {claimed
        ? <p className="odd-ultra-claimed"><Check size={17} aria-hidden="true" />已收入图鉴</p>
        : <button ref={action} type="button" className="odd-button odd-button-primary odd-ultra-collect" disabled={busy || taking} onClick={() => void collect()}>
          <Check size={17} aria-hidden="true" />收入图鉴
        </button>}
      {error && <p role="alert" className="odd-ultra-error">暂时没能收入图鉴，请再试一次。</p>}
    </>}
  </div>;
}
