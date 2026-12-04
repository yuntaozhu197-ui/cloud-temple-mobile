import { useEffect, useRef } from "react";

const WIDTH = 560;
const HEIGHT = 306;
const CENTER_X = WIDTH / 2;
const CENTER_Y = HEIGHT * .43;
const TAU = Math.PI * 2;

type Effect = "wood" | "coronet" | "prism" | "lotus" | "silver" | "lantern";
type Scene = { effect: Effect; duration: number; story: string };

const scenes: Record<string, Scene | undefined> = {
  "squirrel-talisman": { effect: "wood", duration: 2350, story: "一圈圈金纹沿着古松的年轮亮了起来。" },
  "squirrel-diadem": { effect: "coronet", duration: 2550, story: "月轮从匣中升起，沿着星轨托出一顶小金冠。" },
  "koi-prism": { effect: "prism", duration: 2420, story: "池心落下一束晨光，照过琉璃时忽然分成七色。" },
  "koi-lotusGem": { effect: "lotus", duration: 2580, story: "莲瓣一层层展开，水底的星光浮了上来。" },
  "tit-flowerMoon": { effect: "silver", duration: 2460, story: "一片银瓣乘着夜风，绕过月亮轻轻落下。" },
  "tit-spiritFlower": { effect: "lantern", duration: 2720, story: "三盏灯接连亮起，檐下的灵花应着灯火绽放。" },
};

export function getLegendaryScene(id: string) {
  return Object.hasOwn(scenes, id) ? scenes[id] : undefined;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => 1 - (1 - clamp(value)) ** 3;
const reveal = (time: number, from: number, to: number) => ease((time - from) / (to - from));

function background(ctx: CanvasRenderingContext2D, inner: string, mid: string, outer: string) {
  const glow = ctx.createRadialGradient(CENTER_X, CENTER_Y, 15, CENTER_X, CENTER_Y, 310);
  glow.addColorStop(0, inner);
  glow.addColorStop(.50, mid);
  glow.addColorStop(1, outer);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.strokeStyle = "#f6deb829";
  ctx.lineWidth = 1;
  ctx.strokeRect(9.5, 9.5, WIDTH - 19, HEIGHT - 19);
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string | CanvasGradient, angle = 0) {
  if (rx <= 0 || ry <= 0) return;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, alpha = 1) {
  if (alpha <= 0 || size <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * .15, -size * .15, size * .74, 0);
  ctx.quadraticCurveTo(size * .15, size * .15, 0, size);
  ctx.quadraticCurveTo(-size * .15, size * .15, -size * .74, 0);
  ctx.quadraticCurveTo(-size * .15, -size * .15, 0, -size);
  ctx.fill();
  ctx.restore();
}

function ray(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, width: number, tail: string, edge: string) {
  const angle = Math.atan2(by - ay, bx - ax) + Math.PI / 2;
  const ox = Math.cos(angle) * width;
  const oy = Math.sin(angle) * width;
  const fill = ctx.createLinearGradient(ax, ay, bx, by);
  fill.addColorStop(0, tail);
  fill.addColorStop(1, edge);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx + ox, by + oy);
  ctx.lineTo(bx - ox, by - oy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function ripple(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, alpha: number, color: string) {
  if (alpha <= 0 || size <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.ellipse(x, y, size, size * .23, 0, 0, TAU);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function petal(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, length: number, width: number, colors: readonly [string, string], alpha: number, rib = true) {
  if (length < 1 || alpha <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  const fill = ctx.createLinearGradient(0, 0, 0, -length);
  fill.addColorStop(0, colors[0]);
  fill.addColorStop(1, colors[1]);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-width * 1.15, -length * .33, -width * .74, -length * .76, 0, -length);
  ctx.bezierCurveTo(width * .74, -length * .76, width * 1.15, -length * .33, 0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "#fff0dc70";
  ctx.lineWidth = .8;
  ctx.stroke();
  if (rib) {
    ctx.beginPath();
    ctx.moveTo(0, -length * .12);
    ctx.quadraticCurveTo(width * .22, -length * .46, 0, -length * .85);
    ctx.stroke();
  }
  ctx.restore();
}

function wood(ctx: CanvasRenderingContext2D, time: number) {
  background(ctx, "#81502e", "#362522", "#151718");
  const lit = reveal(time, 0, .37);
  for (let root = 0; root < 6; root++) {
    const sign = root % 2 === 0 ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(CENTER_X + sign * 22, 187 + root * 4);
    ctx.bezierCurveTo(CENTER_X + sign * 54, 212 - root * 9, CENTER_X + sign * (118 + root * 15), 225 + root * 10, CENTER_X + sign * (220 + root * 14), 285 - root * 5);
    ctx.strokeStyle = root % 2 ? "#dc996b31" : "#f2b46b46";
    ctx.lineWidth = root % 2 ? 1 : 1.5;
    ctx.stroke();
  }
  for (let ring = 0; ring < 9; ring++) {
    const progress = reveal(time, ring * .047, .31 + ring * .047);
    const radius = 33 + ring * 12;
    ctx.beginPath();
    for (let step = 0; step <= Math.round(progress * 96); step++) {
      const angle = step / 96 * TAU - 1.8;
      const warp = 1 + .033 * Math.cos(angle * 5 + ring * .48) + .035 * Math.sin(angle * 8 - ring * .32);
      const x = CENTER_X + Math.cos(angle) * radius * warp;
      const y = CENTER_Y + Math.sin(angle) * radius * warp * .9;
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = ring % 3 === 0 ? "#ffd584a6" : "#d3975f62";
    ctx.lineWidth = ring % 3 === 0 ? 1.8 : .95;
    ctx.stroke();
  }
  for (let i = 0; i < 21; i++) {
    const angle = i * 2.399 + time * .25;
    const radius = 87 + (i * 37 % 79);
    const upward = Math.sin(time * Math.PI) * (18 + i % 4 * 7);
    star(ctx, CENTER_X + Math.cos(angle) * radius, CENTER_Y + Math.sin(angle) * radius * .73 - upward, 1.1 + i % 5 * .72, "#ffe3a2", lit * (.42 + i % 3 * .17));
  }
}

function coronet(ctx: CanvasRenderingContext2D, time: number) {
  background(ctx, "#51405a", "#21253e", "#101525");
  const rise = reveal(time, 0, .49);
  const moonX = CENTER_X - (1 - rise) * 126 - 30;
  const moonY = 121 + (1 - rise) * 117;
  const halo = ctx.createRadialGradient(moonX, moonY, 38, moonX, moonY, 118);
  halo.addColorStop(0, "#f8d48c81");
  halo.addColorStop(1, "#f3ca8400");
  ellipse(ctx, moonX, moonY, 118, 118, halo);
  const moon = ctx.createLinearGradient(moonX - 78, moonY - 62, moonX + 70, moonY + 54);
  moon.addColorStop(0, "#fff1be");
  moon.addColorStop(1, "#e5ad6c");
  ctx.save();
  ctx.globalAlpha = rise;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 77, -.75, 3.85);
  ctx.bezierCurveTo(moonX - 49, moonY - 8, moonX + 10, moonY + 37, moonX + 57, moonY - 52);
  ctx.fillStyle = moon;
  ctx.fill();
  ctx.restore();
  for (let ring = 0; ring < 3; ring++) {
    const progress = reveal(time, .17 + ring * .06, .65 + ring * .09);
    if (progress <= 0) continue;
    ctx.beginPath();
    ctx.ellipse(CENTER_X, CENTER_Y, 95 + ring * 20, 51 + ring * 12, -.23, -2, -2 + progress * TAU);
    ctx.strokeStyle = ring === 0 ? "#fff0b17d" : "#edc77f53";
    ctx.lineWidth = ring === 0 ? 1.45 : 1;
    ctx.stroke();
    const runner = -2 + progress * TAU;
    star(ctx, CENTER_X + Math.cos(runner) * (95 + ring * 20), CENTER_Y + Math.sin(runner) * (51 + ring * 12) - Math.cos(runner) * 24, 9 - ring * 1.8, "#ffe9a9", progress);
  }
  for (let i = 0; i < 26; i++) {
    const x = 28 + (i * 137.2 % 504);
    const y = 21 + (i * 51.9 % 254);
    star(ctx, x, y, i % 8 === 0 ? 5 : 1 + (i % 4) * .5, "#ffedbb", rise * (.34 + .12 * (i % 3)));
  }
}

const colors = ["#fc6b8c", "#ff9a5d", "#ffe688", "#9cfbb1", "#74f5ec", "#82a0ff", "#d695fd"];

function prism(ctx: CanvasRenderingContext2D, time: number) {
  background(ctx, "#306075", "#202e4b", "#151828");
  const shine = reveal(time, 0, .41);
  ctx.save();
  ctx.globalAlpha = shine * .78;
  ray(ctx, 76, 20, CENTER_X, CENTER_Y, 8, "#fff7d600", "#fff5d9");
  ctx.restore();
  for (const [index, color] of colors.entries()) {
    const progress = reveal(time, .22 + index * .045, .75 + index * .033);
    const length = (256 - index * 4) * progress;
    if (length <= 0) continue;
    const angle = -.55 + index * .222;
    const x = CENTER_X + Math.cos(angle) * length;
    const y = CENTER_Y + Math.sin(angle) * length;
    ctx.save();
    ctx.globalAlpha = progress * .82;
    ray(ctx, CENTER_X, CENTER_Y, x, y, 3 + progress * 9, color, color + "19");
    ctx.restore();
    star(ctx, x, y, 3, color, progress * .8);
    const fragment = reveal(time, .53 + index * .025, .92);
    star(ctx, CENTER_X - 86 - index % 4 * 15, 170 + index * 12, 2.5 + index % 3, color, fragment * .86);
  }
  for (let ring = 0; ring < 5; ring++) {
    const progress = reveal(time, .38 + ring * .075, .9);
    ripple(ctx, CENTER_X, 224, (44 + ring * 21) * progress, .41 * progress, "#91d7eb");
  }
}

function lotus(ctx: CanvasRenderingContext2D, time: number) {
  background(ctx, "#645576", "#272b47", "#141b2a");
  for (let ring = 0; ring < 5; ring++) {
    const progress = reveal(time, .13 + ring * .079, .79);
    ripple(ctx, CENTER_X, 223, (57 + ring * 32) * progress, .56 * progress, ring % 2 ? "#d0b9ed" : "#88d5cc");
  }
  for (const [index, angle] of [-1.28, 1.28, -.9, .9, -.53, .53, -.20, .20].entries()) {
    const appear = reveal(time, .1 + index * .05, .57 + index * .04);
    petal(ctx, CENTER_X, 219, angle * (.17 + .83 * appear), (123 - Math.abs(angle) * 21) * (.56 + .44 * appear), 17 + index % 2 * 2, ["#765f9764", "#f6c0e4e8"], appear * .91);
  }
  for (let i = 0; i < 13; i++) {
    const progress = reveal(time, .39 + i * .028, .86 + i * .01);
    const flare = i % 5 === 0 ? 6 : 1.7 + i % 4;
    const offset = ((i * 37) % 183) - 91;
    star(ctx, CENTER_X + offset * (.28 + progress * .85), 211 - (55 + i * 8) * progress, flare, i % 2 ? "#d5ffec" : "#fff1c6", progress * .83);
  }
}

function silver(ctx: CanvasRenderingContext2D, time: number) {
  background(ctx, "#4f637b", "#27334e", "#181d30");
  const phase = reveal(time, .02, .45);
  const mx = WIDTH * .68;
  const my = 101;
  const halo = ctx.createRadialGradient(mx, my, 45, mx, my, 103);
  halo.addColorStop(0, "#e5eaff70");
  halo.addColorStop(1, "#c3e6ff00");
  ellipse(ctx, mx, my, 103, 103, halo);
  ctx.save();
  ctx.globalAlpha = phase;
  const moon = ctx.createLinearGradient(mx - 52, my - 50, mx + 49, my + 50);
  moon.addColorStop(0, "#fff1d7");
  moon.addColorStop(1, "#8da7d7");
  ellipse(ctx, mx, my, 56, 56, moon);
  ellipse(ctx, mx - 18, my - 9, 15, 6, "#788cac56", -.23);
  ellipse(ctx, mx + 16, my + 13, 10, 12, "#7e91b345", -.46);
  ellipse(ctx, mx + 23, my - 24, 9, 4, "#fff8dd6b", -.4);
  ctx.restore();
  for (let stream = 0; stream < 4; stream++) {
    const drift = reveal(time, .13 + stream * .06, .91);
    ctx.beginPath();
    ctx.moveTo(24, 156 + stream * 23);
    ctx.bezierCurveTo(182 * drift + 28, 146 - stream * 18, 361 * drift + 24, 208 + stream * 8, 24 + 499 * drift, 64 + stream * 18);
    ctx.strokeStyle = stream % 2 ? "#e3f0ff45" : "#d1dfef79";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for (let i = 0; i < 17; i++) {
    const progress = reveal(time, .2 + i * .026, .68 + i * .015);
    const endX = 66 + i * 26;
    const x = mx + (endX - mx) * progress;
    const y = 74 + Math.sin(i * .72 + progress * 2.8) * 23 + (i % 5 * 18 + 40) * progress;
    petal(ctx, x, y, i * .69 - progress * 2.4, 8 + i % 6 * 2.2, 3 + i % 3, ["#8aafd055", "#fff9f0"], progress * (.55 + i % 3 * .16), false);
  }
}

function lantern(ctx: CanvasRenderingContext2D, time: number) {
  background(ctx, "#684151", "#332435", "#1c1929");
  for (const [index, x] of [143, 418, 280].entries()) {
    const y = index === 2 ? 44 : 84;
    const lit = reveal(time, .15 + index * .16, .42 + index * .16);
    const halo = ctx.createRadialGradient(x, y, 2, x, y, 59);
    halo.addColorStop(0, "#ffc7918e");
    halo.addColorStop(1, "#fa967200");
    ctx.save();
    ctx.globalAlpha = lit;
    ellipse(ctx, x, y, 59, 59, halo);
    ctx.restore();
    const paper = ctx.createLinearGradient(x - 15, y, x + 15, y);
    paper.addColorStop(0, lit > .18 ? "#994349" : "#513742");
    paper.addColorStop(.5, `rgba(255,215,133,${lit})`);
    paper.addColorStop(1, "#81394e");
    ellipse(ctx, x, y, 13, 17, paper);
    ctx.beginPath();
    ctx.moveTo(x, 7);
    ctx.lineTo(x, y - 17);
    ctx.moveTo(x - 8, y - 17);
    ctx.lineTo(x + 8, y - 17);
    ctx.moveTo(x - 8, y + 17);
    ctx.lineTo(x + 8, y + 17);
    ctx.moveTo(x, y + 17);
    ctx.lineTo(x, y + 26);
    ctx.strokeStyle = "#f3b77989";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  const bloom = reveal(time, .42, .91);
  for (let i = 0; i < 12; i++) {
    const angle = i * TAU / 12;
    const length = (95 + i % 3 * 15) * bloom;
    petal(ctx, CENTER_X, CENTER_Y + 13, angle, length, 12 + i % 2 * 4, ["#693b6666", i % 2 ? "#e093a8af" : "#efbf9c89"], bloom * .76);
    star(ctx, CENTER_X + Math.sin(angle) * (length + 15), CENTER_Y + 13 - Math.cos(angle) * (length + 15), i % 3 === 0 ? 5.5 : 2.6, "#ffdeac", bloom * .8);
  }
}

const painters: Record<Effect, (ctx: CanvasRenderingContext2D, progress: number) => void> = {
  wood, coronet, prism, lotus, silver, lantern,
};

export default function LegendaryReveal({ scene, playing }: { scene: Scene; playing: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const paint = painters[scene.effect];
    if (!playing) {
      paint(ctx, 1);
      return;
    }
    let frame = 0;
    const started = performance.now();
    const draw = (now: number) => {
      const progress = clamp((now - started) / scene.duration);
      paint(ctx, progress);
      if (progress < 1) frame = requestAnimationFrame(draw);
    };
    draw(started);
    return () => cancelAnimationFrame(frame);
  }, [scene, playing]);

  return <canvas ref={canvas} className="odd-legend-art" width={WIDTH} height={HEIGHT} />;
}
