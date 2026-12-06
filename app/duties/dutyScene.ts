export type DutyActivityId = "sweep" | "water" | "feed";
export type DutyPoint = { x: number; y: number };

export const DUTY_WIDTH = 640;
export const DUTY_HEIGHT = 400;

const LEAF_PILES = [{ x: 142, y: 175 }, { x: 325, y: 148 }, { x: 495, y: 192 }, { x: 239, y: 269 }, { x: 453, y: 310 }];
const FLOWERS = [{ x: 119, y: 246 }, { x: 252, y: 220 }, { x: 384, y: 243 }, { x: 515, y: 224 }];
const FEED_POINTS = [{ x: 242, y: 262 }, { x: 395, y: 214 }, { x: 465, y: 279 }];
const FLOWER_COLORS = ["#cd7359", "#dea650", "#ad849b", "#cf8581"];
const FLOWER_HIGHLIGHTS = ["#edb391", "#f1cd76", "#d1acb9", "#f1bca5"];
const LEAF_COLORS = ["#a95038", "#c77b47", "#d39b59", "#cfac62", "#92794b"];

export const DUTY_TOTALS: Record<DutyActivityId, number> = { sweep: LEAF_PILES.length, water: FLOWERS.length, feed: FEED_POINTS.length };
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const easeOut = (n: number) => 1 - (1 - clamp01(n)) ** 3;

function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function fill(ctx: CanvasRenderingContext2D, shape: string, ink: string | CanvasGradient) {
  ctx.fillStyle = ink;
  ctx.fill(new Path2D(shape));
}

function stroke(ctx: CanvasRenderingContext2D, shape: string, ink: string, width = 1) {
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = ink;
  ctx.stroke(new Path2D(shape));
}

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, ink: string | CanvasGradient, angle = 0) {
  if (rx <= 0 || ry <= 0) return;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fillStyle = ink;
  ctx.fill();
}

function wash(ctx: CanvasRenderingContext2D, x: number, y: number, ex: number, ey: number, first: string, last: string) {
  const gradient = ctx.createLinearGradient(x, y, ex, ey);
  gradient.addColorStop(0, first);
  gradient.addColorStop(1, last);
  return gradient;
}

function texture(ctx: CanvasRenderingContext2D, seed: number, ink: string) {
  const random = randomFrom(seed);
  ctx.strokeStyle = ink;
  ctx.lineWidth = .66;
  ctx.beginPath();
  for (let n = 0; n < 3300; n++) {
    const x = random() * DUTY_WIDTH, y = random() * DUTY_HEIGHT;
    ctx.moveTo(x, y);
    ctx.lineTo(x + .7 + random() * 4, y + (random() - .5) * 1.6);
  }
  ctx.stroke();
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, angle: number, ink: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  const outline = "M-19 0 Q-13-6-11-13 Q-6-9-2-18 Q3-14 8-15 Q10-10 15-10 Q15-6 21-4 Q18 2 13 4 Q9 12 5 9 Q-2 16-6 9 Q-12 10-14 5 Z";
  ctx.translate(1.9, 2.6);
  fill(ctx, outline, "#624a3880");
  ctx.translate(-1.9, -2.6);
  fill(ctx, outline, ink);
  fill(ctx, "M-18 0 Q-13-6-11-13 Q-6-9-2-18 Q3-14 8-15 Q10-10 15-10 L20-4 Q-1-6-18 0Z", "#f2d5a14d");
  stroke(ctx, "M-23 4 Q1-4 17-5 M-7 0 Q-6-5-3-9 M5-3 Q6 0 9 2", "#efe0aa94", 1.15);
  ctx.restore();
}

function stone(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color = "#a5a080") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 53, height / 25);
  fill(ctx, "M-25 1 Q-24-8-12-13 Q-1-16 10-12 Q23-9 26 1 Q22 11 3 13 Q-16 14-25 7Z", "#636f59");
  fill(ctx, "M-25 1 Q-22-10-12-13 Q-1-16 10-12 Q23-9 26 1 Q12 5 0 4 Q-14 7-25 1Z", color);
  stroke(ctx, "M-19 0 Q-13-6-5-7 M6 1 L12-4", "#f4da9790", 1.1);
  ctx.restore();
}

function bush(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, seed: number) {
  const random = randomFrom(seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 98, width / 98);
  oval(ctx, 0, 22, 62, 17, "#54654b83", -.02);
  for (let i = 0; i < 28; i++) {
    const angle = random() * Math.PI;
    const distance = Math.sqrt(random());
    oval(ctx, Math.cos(angle) * distance * 52, 17 - Math.sin(angle) * distance * 50, 11 + random() * 12, 4 + random() * 8, ["#72835c", "#849567", "#9ca574", "#647958"][i % 4], (random() - .5) * .9);
  }
  ctx.restore();
}

function lantern(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  oval(ctx, 1, 3, 37, 9, "#64725555");
  fill(ctx, "M-27-6L-20-13H22L30-5L24 2H-23Z", "#9b9878");
  fill(ctx, "M-12-10L-7-51H10L14-10Z", wash(ctx, -8,-34, 11,-10, "#c7b995", "#929073"));
  fill(ctx, "M-20-52L-17-78L17-80L23-54Q0-47-20-52Z", "#9a9676");
  fill(ctx, "M-13-56L-12-74H6L8-55Z", "#625d44");
  fill(ctx, "M-9-58L-7-70H1L4-57Z", "#eeba74");
  fill(ctx, "M-28-78Q-17-84-10-95Q1-106 10-95Q17-84 30-78Q1-70-28-78Z", "#6d8065");
  stroke(ctx, "M-22-79Q-2-78 23-80 M-7-15L-3-44 M-18-51L17-51", "#d9ca9a93", 1.8);
  oval(ctx, 0, -104, 4.6, 5.2, "#6e8165");
  ctx.restore();
}

function sweepBackground(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = wash(ctx, 0, 0, 0, 400, "#f1d6ac", "#b3ae8b");
  ctx.fillRect(0, 0, 640, 400);
  oval(ctx, 272, 56, 36, 36, "#fff0be");
  fill(ctx, "M0 93Q61 78 100 49Q124 31 151 61Q169 78 195 76Q238 68 264 96Q291 116 350 97Q405 74 441 42Q456 32 482 56Q540 117 640 88V204H0Z", "#b8bc9a");
  fill(ctx, "M0 103Q63 86 118 106Q174 134 222 105Q247 94 287 116Q339 145 392 118Q428 91 480 112Q550 136 640 109V213H0Z", "#97a682");
  fill(ctx, "M0 149Q104 131 184 153Q282 191 455 149Q545 134 640 169V400H0Z", "#a6ab83");
  fill(ctx, "M178 118Q332 104 468 118L618 400H13Z", wash(ctx, 289,100, 305,400, "#e0d0ab", "#b9b397"));

  for (const [y, left, right] of [[132, 171, 475], [174, 146, 497], [224, 118, 527], [281, 86, 557], [344, 44, 588]]) {
    fill(ctx, `M${left} ${y}Q324 ${y + 7} ${right} ${y}L${right + 6} ${y + 10}Q329 ${y + 18} ${left - 6} ${y + 10}Z`, "#a19c82");
    stroke(ctx, `M${left} ${y}Q327 ${y + 7} ${right} ${y}`, "#ede0b8", 2.2);
  }
  stroke(ctx, "M231 119L225 138 M302 141L302 171 M399 138L406 173 M181 184L163 224 M282 187L278 226 M444 186L460 226 M224 236L214 283 M385 236L395 283 M144 293L120 340 M311 298L310 349 M481 291L504 344 M223 356L210 398 M413 356L430 399", "#8f8e765e", 1.55);
  stroke(ctx, "M9 221Q69 174 181 127 M448 127Q584 170 635 217", "#714e3e", 13);
  stroke(ctx, "M7 217Q70 167 181 125 M448 124Q585 169 636 214", "#bd8b61", 6);
  for (const [x, y, height] of [[21, 223, 55], [78, 188, 46], [128, 158, 31], [512, 156, 32], [567, 182, 43], [619, 214, 54]]) {
    fill(ctx, `M${x - 5} ${y - 9}h10l1 ${height}h-12Z`, wash(ctx, x - 6, y, x + 5, y, "#aa7858", "#784a39"));
    oval(ctx, x, y - 9, 8, 4, "#c1956b");
  }
  bush(ctx, 30, 345, 152, 22);
  bush(ctx, 610, 351, 145, 58);
  bush(ctx, 85, 278, 69, 38);
  bush(ctx, 554, 288, 71, 68);
  lantern(ctx, 71, 322, .79);
  lantern(ctx, 571, 311, .75);
  for (const [x, y, size] of [[114, 322, 25], [51, 352, 29], [545, 336, 32], [578, 351, 37]]) stone(ctx, x, y, size, size * .48);
}

function waterBackground(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = wash(ctx, 0, 0, 0, 400, "#ddbd8d", "#8b9a74");
  ctx.fillRect(0, 0, 640, 400);
  fill(ctx, "M0 0H640V172Q320 198 0 162Z", wash(ctx, 87,35, 502,206, "#c4a675", "#e6c89b"));
  fill(ctx, "M0 34Q319 43 640 36V58Q321 64 0 57Z", "#735b43");
  fill(ctx, "M0 54Q319 60 640 54V69Q321 74 0 68Z", "#aa8155");
  for (const x of [49, 211, 427, 579]) {
    fill(ctx, `M${x - 10} 64L${x + 12} 62L${x + 10} 184L${x - 9} 181Z`, wash(ctx, x - 11, 65, x + 13, 132, "#ac7354", "#704e3d"));
    stroke(ctx, `M${x - 5} 70v92`, "#d29469ad", 2.5);
  }
  for (const x of [127, 319, 510]) {
    fill(ctx, `M${x-45} 85h90v62h-90Z`, "#927956");
    fill(ctx, `M${x-39} 90h78v50h-78Z`, "#989c74");
    for (let dx = -35; dx < 39; dx += 14) {
      stroke(ctx, `M${x + dx} 91l0 48 M${x + dx} 91l${Math.min(16, 37-dx)} 15 M${x + dx} 118l${Math.min(16, 37-dx)} 16`, "#c5a677", 2.7);
    }
    stroke(ctx, `M${x-38} 115h76 M${x-38} 132h76`, "#b99a6c", 2.6);
  }
  stroke(ctx, "M0 164Q320 186 640 171", "#9e865e", 8);
  bush(ctx, 4, 226, 101, 343);
  bush(ctx, 617, 217, 104, 220);
  fill(ctx, "M38 265Q318 230 598 264L632 326Q314 383 8 327Z", "#665f42");
  fill(ctx, "M49 266Q319 239 586 267L610 315Q310 355 35 316Z", wash(ctx, 0,262, 0,339, "#9d885d", "#7e694c"));
  fill(ctx, "M13 325Q320 367 625 323L602 357Q323 399 32 359Z", wash(ctx, 0,320, 0,375, "#b8ad85", "#8b8b70"));
  stroke(ctx, "M18 327Q306 372 621 326 M31 346Q319 390 608 345", "#e5cf9d9b", 3.1);
  for (let n = 0; n < 9; n++) {
    const x = 57 + 66 * n;
    const y = 333 + 30 * Math.sin(n * Math.PI / 8);
    stroke(ctx, `M${x} ${y}l-3 15`, "#7a796268", 1.5);
  }
  for (const [x, y, width] of [[76, 292, 35], [178, 312, 29], [304, 313, 22], [448, 312, 28], [546, 298, 27]]) stone(ctx, x, y, width, width * .48, "#ac9a71");
  for (const [x, y, width] of [[52, 390, 63], [229, 393, 51], [540, 390, 86]]) stone(ctx, x, y, width, width * .31);
}

function lotus(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, flowering: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  oval(ctx, 0, 4, 34, 14, "#28524968", -.06);
  fill(ctx, "M-34-1Q-31-13-8-15Q17-18 33-8L10 0L34 1Q23 16-3 15Q-27 12-34-1Z", wash(ctx, -13, -15, 20, 13, "#a1b47c", "#4b7c5d"));
  stroke(ctx, "M-26-2Q-6 7 9 0L-9-10 M9 0L-8 10", "#e5db9d7c", 1.5);
  if (flowering) {
    fill(ctx, "M-12-12Q-21-20-15-34Q-5-32 0-22Q7-36 17-34Q22-23 14-12Q2-3-12-12Z", "#ba706d");
    fill(ctx, "M-6-9Q-22-12-25-27Q-10-28-4-18Q-8-24 0-37Q9-30 7-19Q17-28 25-23Q17-10 5-8Z", wash(ctx, 0,-36, 0,-8, "#f6dbb6", "#d78d87"));
    stroke(ctx, "M0-31Q3-23 2-17 M-17-22L-8-15 M18-20L10-14", "#fae4bea8", 1.5);
    oval(ctx, 1, -13, 4, 3, "#e7b964");
  }
  ctx.restore();
}

const POND_SHAPE = "M65 242Q84 160 200 122Q324 85 467 123Q555 145 587 200Q626 266 546 320Q465 374 311 356Q175 358 98 313Q58 287 65 242Z";

function pondBackground(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = wash(ctx, 0, 0, 0, 400, "#d4cea9", "#9ba585");
  ctx.fillRect(0, 0, 640, 400);
  fill(ctx, "M0 133Q108 119 211 146Q387 130 640 114V400H0Z", "#a3ab87");
  fill(ctx, "M0 35Q124 67 218 52Q338 37 455 51Q572 65 640 24V63Q572 97 454 79Q335 61 219 79Q123 90 0 65Z", "#80755b");
  fill(ctx, "M0 31Q114 62 218 47Q338 32 455 47Q572 61 640 21V40Q565 77 452 62Q330 45 217 64Q102 71 0 54Z", "#a28d66");
  stroke(ctx, "M5 43Q133 77 216 56Q344 40 454 54Q560 71 630 35", "#e2c78f", 2.2);
  for (let index = 0; index < 12; index++) {
    const x = 16 + 55 * index;
    const y = 43 + 8 * Math.sin(index * Math.PI / 4);
    stroke(ctx, `M${x} ${y}l-4 15`, "#635f4975", 2);
  }
  fill(ctx, "M45 240Q74 140 197 100Q304 65 471 103Q566 121 607 191Q654 275 556 336Q467 394 304 376Q166 374 84 328Q37 299 45 240Z", "#7a8768");
  fill(ctx, POND_SHAPE, wash(ctx, 251,105, 395,359, "#b7c6a1", "#568a82"));
  ctx.save();
  ctx.clip(new Path2D(POND_SHAPE));
  fill(ctx, "M61 198Q211 161 333 182Q436 201 603 171L618 236Q510 268 377 229Q226 209 59 250Z", "#b8cda586");
  fill(ctx, "M61 267Q137 246 229 267Q363 292 478 266Q543 249 609 264V373H61Z", "#4d897d62");
  const random = randomFrom(3109);
  for (let index = 0; index < 58; index++) {
    const x = 72 + random() * 500;
    const y = 113 + random() * 230;
    const len = 5 + random() * 36;
    stroke(ctx, `M${x} ${y}q${len * .4} 2 ${len} ${Math.sin(x) * 3}`, index % 2 ? "#e7e5b46b" : "#c6d8aa84", .5 + random());
  }
  ctx.restore();
  for (const [x, y, w, h] of [[91, 181, 43, 23], [69, 211, 40, 23], [59, 243, 33, 19], [63, 278, 43, 23], [88, 311, 42, 23], [130, 337, 53, 24], [180, 355, 55, 25], [236, 364, 58, 22], [297, 367, 56, 23], [359, 373, 59, 23], [417, 369, 57, 23], [475, 355, 58, 24], [528, 337, 51, 26], [565, 307, 46, 27], [590, 274, 36, 21], [607, 233, 41, 24], [596, 203, 49, 23], [157, 129, 46, 23], [209, 112, 52, 23], [263, 102, 61, 22], [326, 101, 56, 22], [386, 104, 59, 22], [443, 114, 58, 25]]) stone(ctx,x,y,w,h);
  bush(ctx, 43, 163, 71, 654);
  bush(ctx, 616, 133, 69, 349);
  lantern(ctx, 45, 184, .65);
}

function pondFoliage(ctx: CanvasRenderingContext2D) {
  lotus(ctx, 173, 178, 1.03, true);
  lotus(ctx, 211, 186, .63, false);
  lotus(ctx, 516, 200, .97, true);
  lotus(ctx, 547, 209, .72, false);
  lotus(ctx, 151, 298, .82, false);
  lotus(ctx, 485, 324, .84, true);
}

const backgrounds = { sweep: sweepBackground, water: waterBackground, feed: pondBackground };

function makeBackground(id: DutyActivityId) {
  const canvas = document.createElement("canvas");
  canvas.width = DUTY_WIDTH;
  canvas.height = DUTY_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  backgrounds[id](ctx);
  texture(ctx, 3524, "#57442f22");
  texture(ctx, 709, "#fff5c679");
  return canvas;
}

function makePondFoliage() {
  const canvas = document.createElement("canvas");
  canvas.width = DUTY_WIDTH;
  canvas.height = DUTY_HEIGHT;
  const layer = canvas.getContext("2d");
  if (layer) pondFoliage(layer);
  return layer ? canvas : null;
}

const pileLeaves = LEAF_PILES.map((pile, index) => {
  const random = randomFrom(103 + index * 51);
  return Array.from({ length: 12 }, (_, leafIndex) => ({
    x: pile.x + (random() - .5) * 80,
    y: pile.y + (random() - .5) * 38,
    size: .39 + random() * .52,
    angle: random() * Math.PI * 2,
    color: LEAF_COLORS[leafIndex % LEAF_COLORS.length],
  }));
});

function broom(ctx: CanvasRenderingContext2D, pointer: DutyPoint, angle = -.53) {
  ctx.save();
  ctx.translate(pointer.x, pointer.y);
  ctx.rotate(angle);
  oval(ctx, 1, 12, 40, 10, "#624c304e");
  stroke(ctx, "M1 -117L3-22", "#60452f", 10.5);
  stroke(ctx, "M-1 -117L1-22", "#ba8a57", 5.5);
  stroke(ctx, "M-1 -113L0-31", "#ebc082a8", 1.5);
  fill(ctx, "M-9-30Q2-35 14-31Q20-12 36 12Q5 25-33 12Q-18-5-9-30Z", wash(ctx, 0,-32, 0,21, "#905f39", "#d6af65"));
  for (let i = -3; i <= 3; i++) stroke(ctx, `M${2+i*2} -27Q${2+i*5} -1 ${2+i*8.8} ${15-Math.abs(i)}`, i % 2 ? "#f3d58d" : "#936b4199", 1.55);
  stroke(ctx, "M-12 -21Q1-15 18-21 M-14-16Q2-10 21-17", "#774634", 3.6);
  ctx.restore();
}

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(size, size);
  fill(ctx, "M0-9Q2-2 9 0Q2 2 0 9Q-2 2-9 0Q-2-2 0-9Z", "#fff0b1");
  ctx.restore();
}

function plant(ctx: CanvasRenderingContext2D, point: DutyPoint, index: number, growth: number, time: number) {
  const sway = Math.sin(time * 1.7 + index) * (1.2 + 2.6 * growth);
  ctx.save();
  ctx.translate(point.x, point.y);
  const height = -41 - growth * 16;
  oval(ctx, 0, 57, 36, 8, "#504e3452");
  stroke(ctx, `M-4 57Q-11 23 ${sway - 1} 7Q${sway + 4} -17 ${sway} ${height}`, "#43634c", 5.1);
  stroke(ctx, `M-6 53Q-8 23 ${sway} 11Q${sway + 3} -17 ${sway} ${height}`, "#93ab69", 1.65);
  fill(ctx, "M-3 33Q-33 29-43 4Q-13 3-3 33Z M0 10Q19-18 45-9Q33 11 0 10Z M-6 53Q-28 49-37 32Q-13 28-6 53Z", "#557652");
  stroke(ctx, "M-5 31Q-20 20-37 9 M3 10Q17 2 37-7 M-8 51Q-21 43-31 36", "#b4b77895", 2);
  ctx.translate(sway, height);
  if (growth < 1) {
    ctx.globalAlpha = 1 - growth;
    fill(ctx, "M-4 8Q-26-10-11-26Q-4-32 2-36Q24-25 18-6Q13 8 1 12Z", FLOWER_COLORS[index]);
    stroke(ctx, "M-3 4Q-16-15-2-30 M6 4Q17-12 9-24", FLOWER_HIGHLIGHTS[index], 2.2);
    fill(ctx, "M-17 1Q-10-1 0 9Q10 0 17-2Q13 13 0 16Q-10 13-17 1Z", "#5b7854");
    ctx.globalAlpha = 1;
  }
  if (growth > .02) {
    const count = index === 1 ? 11 : index === 2 ? 6 : 8;
    ctx.globalAlpha = Math.min(1, growth * 1.45);
    ctx.scale(.35 + growth * .65, .35 + growth * .65);
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI * 2 / count + index * .24);
      fill(ctx, "M-1 3Q-24-8-24-26Q-22-39-11-42Q1-47 9-36Q20-41 23-27Q22-12 4 0Z", FLOWER_COLORS[index]);
      stroke(ctx, "M-2-2Q-8-16-11-31 M2-3Q2-21 10-28", `${FLOWER_HIGHLIGHTS[index]}af`, 1.8);
      ctx.restore();
    }
    oval(ctx, 0, 0, 16, 15, FLOWER_HIGHLIGHTS[index]);
    oval(ctx, 0, 0, 9, 8, "#9e7043");
    for (let i = 0; i < 9; i++) oval(ctx, Math.sin(i * 2.4) * (4 + i), Math.cos(i * 2.4) * (3 + i), 1.55, 1.5, "#f1ce74");
  }
  ctx.restore();
}

function wateringCan(ctx: CanvasRenderingContext2D, point: DutyPoint, time: number, reducedMotion: boolean) {
  ctx.save();
  ctx.translate(point.x + 36, point.y - 94);
  ctx.rotate(-.30);
  stroke(ctx, "M19-15Q63-41 65-11Q64 11 31 15", "#476d63", 8);
  stroke(ctx, "M19-17Q61-42 64-11Q61 8 33 12", "#a2af83", 2.3);
  fill(ctx, "M-30-22Q2-32 31-21L38 22Q13 35-35 24Z", wash(ctx, -27,-24, 34,28, "#a2b58c", "#5b8c7c"));
  stroke(ctx, "M-27-16Q3-23 29-16 M-30 17Q3 27 34 16", "#dce3adad", 2.7);
  fill(ctx, "M-31 9Q-51 8-64-3L-82-17L-76-25Q-61-17-51-12L-31-6Z", "#6d9680");
  oval(ctx, -81, -21, 8, 5, "#4d776b", -.45);
  oval(ctx, 1, -22, 24, 5, "#5d8270");
  ctx.restore();
  for (let i = 0; i < 12; i++) {
    const portion = reducedMotion ? ((i + 1) / 13) : (time * 2.4 + i / 12) % 1;
    const x = point.x - 45 + portion * (29 + i % 3 * 9);
    const y = point.y - 91 + portion ** 1.4 * 118;
    oval(ctx, x, y, 1.7 + portion, 4 - portion * 1.6, i % 3 ? "#d9f1e2d9" : "#7cb8a8", -.2 + portion * .1);
  }
}

const KOI_SHAPES = {
  shadow: new Path2D("M-38 1 Q-26-12 12-14 Q35-15 38 0 Q31 17 5 14 Q-19 12-38 1Z"),
  tail: new Path2D("M-26-2Q-39-20-55-17Q-49-6-50 0Q-52 7-57 17Q-37 16-26 4Z"),
  body: new Path2D("M-31 0Q-16-11 7-13Q28-14 34-3Q38 9 22 13Q-3 18-31 3Z"),
  upper: new Path2D("M3-8Q-7-29-24-27Q-20-18-12-9Z"),
  lower: new Path2D("M6 9Q-5 28-22 28Q-17 17-12 9Z"),
  splashes: [new Path2D("M-28-4Q-13-11-9-7Q-16 0-9 8Q-17 11-28 3Z M6-13Q18-14 26-7Q20-2 28 5Q17 12 9 10Q3 5 8-1Q14-6 6-13Z"), new Path2D("M-18-9Q-3-15 4-10Q-4-6 2 0Q7 9 0 14Q-18 11-14 4Q-10-2-18-9Z M22-12Q35-8 35-1L25 2Q17-3 22-12Z")],
};

type Fish = { x: number; y: number; angle: number; size: number; color: string; patch: string; speed: number; phase: number; pattern: number };

function koi(ctx: CanvasRenderingContext2D, fish: Fish, time: number, reducedMotion: boolean) {
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(fish.angle);
  ctx.scale(fish.size, fish.size);
  ctx.fillStyle = "#224d4559";
  ctx.fill(KOI_SHAPES.shadow);
  ctx.save();
  ctx.translate(-26, 0);
  ctx.rotate(reducedMotion ? 0 : Math.sin(time * 10.2 + fish.phase) * .26);
  ctx.translate(26, 0);
  ctx.fillStyle = fish.patch;
  ctx.globalAlpha = .72;
  ctx.fill(KOI_SHAPES.tail);
  ctx.restore();
  ctx.fillStyle = `${fish.color}bc`;
  ctx.fill(KOI_SHAPES.upper);
  ctx.fill(KOI_SHAPES.lower);
  ctx.fillStyle = fish.color;
  ctx.fill(KOI_SHAPES.body);
  ctx.fillStyle = fish.patch;
  ctx.fill(KOI_SHAPES.splashes[fish.pattern]);
  stroke(ctx, "M-15-3Q1-11 16-8 M-14 1Q-2-4 8-3", "#fff1b990", 1.4);
  oval(ctx, 26, -6, 1.8, 1.6, "#4c4238");
  oval(ctx, 26, 6.2, 1.8, 1.6, "#4c4238");
  ctx.restore();
}

function ripple(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, opacity: number) {
  if (opacity <= 0 || radius <= 0) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#e6f0d6";
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * .62, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function distanceToSegment(point: DutyPoint, from: DutyPoint, to: DutyPoint) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const fraction = clamp01(((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(point.x - from.x - dx * fraction, point.y - from.y - dy * fraction);
}

function closestFlower(point: DutyPoint) {
  let found = -1;
  let distance = 70;
  FLOWERS.forEach((plant, index) => {
    const delta = Math.hypot(point.x - plant.x, (point.y - plant.y + 24) * .7);
    if (delta < distance) { distance = delta; found = index; }
  });
  return found;
}

export function createDutyScene(canvas: HTMLCanvasElement, id: DutyActivityId, reducedMotion: boolean, onProgress: (value: number) => void, onReady: () => void) {
  const ctx = canvas.getContext("2d");
  const background = makeBackground(id);
  if (!ctx || !background) return null;
  const output = ctx;
  const sheet = background;
  const waterArea = id === "feed" ? new Path2D(POND_SHAPE) : null;
  const foliage = id === "feed" ? makePondFoliage() : null;
  const removedPiles = new Map<number, { time: number; x: number; y: number }>();
  const growth = Array<number>(FLOWERS.length).fill(0);
  const bloomAt = Array<number>(FLOWERS.length).fill(-1);
  const fish: Fish[] = [
    { x: 247, y: 172, angle: 0, size: .83, color: "#efc081", patch: "#c46e48", speed: .78, phase: 0, pattern: 0 },
    { x: 399, y: 267, angle: .6, size: 1.05, color: "#f2deab", patch: "#c76b4c", speed: 1.10, phase: .86, pattern: 1 },
    { x: 332, y: 257, angle: -.9, size: .76, color: "#ebc06b", patch: "#a26a4f", speed: 1.28, phase: 1.75, pattern: 0 },
    { x: 561, y: 244, angle: 2.2, size: .88, color: "#ecd1ab", patch: "#846758", speed: 1.02, phase: 2.78, pattern: 1 },
    { x: 218, y: 257, angle: 2.6, size: .70, color: "#df9b65", patch: "#a86750", speed: 1.21, phase: 3.65, pattern: 0 },
    { x: 436, y: 170, angle: 3.5, size: .71, color: "#f0ce83", patch: "#c58755", speed: .83, phase: 4.53, pattern: 1 },
    { x: 304, y: 303, angle: -3, size: .63, color: "#dfbea0", patch: "#a25944", speed: .91, phase: 5.6, pattern: 0 },
  ];
  let pointer: DutyPoint | null = null;
  let requestedWater = -1;
  let assistWater = false;
  let lastFeed: { point: DutyPoint; time: number } | null = null;
  let sweptByAssist: { point: DutyPoint; time: number } | null = null;
  let done = 0;
  let finishedAt = 0;
  let notified = false;
  let frame = 0;
  let last = performance.now();

  function award(now: number) {
    if (done >= DUTY_TOTALS[id]) return;
    done++;
    onProgress(done);
    if (done === DUTY_TOTALS[id]) finishedAt = now + (reducedMotion ? 170 : id === "feed" ? 1500 : 650);
  }

  function moveFish(now: number, dt: number) {
    const time = now / 1000;
    fish.forEach((swimmer, index) => {
      const swim = (reducedMotion ? 0 : time) * .40 * swimmer.speed + swimmer.phase;
      const homeX = 321 + Math.cos(swim) * (142 + index % 3 * 25);
      const homeY = 231 + Math.sin(swim * 1.05) * (57 + index % 2 * 18);
      const age = lastFeed ? (now - lastFeed.time) / 1000 : 5;
      const gather = clamp01((2.05 - age) / .82);
      const targetX = lastFeed ? homeX + (lastFeed.point.x + Math.cos(index * 2.4) * 56 - homeX) * gather : homeX;
      const targetY = lastFeed ? homeY + (lastFeed.point.y + Math.sin(index * 2.4) * 45 - homeY) * gather : homeY;
      const safeDistance = Math.max(1, Math.hypot((targetX - 328) / 209, (targetY - 229) / 87));
      const x = 328 + (targetX - 328) / safeDistance;
      const y = 229 + (targetY - 229) / safeDistance;
      const blend = reducedMotion ? 1 : 1 - Math.exp(-dt * (lastFeed && age < 1.12 ? 1.68 + index * .21 : .95));
      const dx = x - swimmer.x;
      const dy = y - swimmer.y;
      swimmer.x += dx * blend;
      swimmer.y += dy * blend;
      if (Math.abs(dx) + Math.abs(dy) > .8) {
        const target = Math.atan2(dy, dx) - .05;
        const delta = Math.atan2(Math.sin(target - swimmer.angle), Math.cos(target - swimmer.angle));
        swimmer.angle += delta * (reducedMotion ? 1 : Math.min(1, dt * 4.7));
      }
    });
  }

  function paint(now: number) {
    output.drawImage(sheet, 0, 0);
    const time = now / 1000;
    if (id === "sweep") {
      pileLeaves.forEach((leaves, index) => {
        const cleared = removedPiles.get(index);
        const age = cleared ? (now - cleared.time) / 730 : 0;
        if (cleared && (age > 1 || reducedMotion)) return;
        output.save();
        output.globalAlpha = 1 - clamp01(age);
        if (!cleared) oval(output, LEAF_PILES[index].x, LEAF_PILES[index].y + 7, 41, 13, "#6751344d", -.06);
        leaves.forEach((item, itemIndex) => {
          const shift = cleared ? easeOut(age) * (55 + itemIndex % 4 * 14) : 0;
          leaf(output, item.x + shift * (cleared?.x ?? 0), item.y + shift * (cleared?.y ?? 0) - Math.sin(Math.PI * age) * 33, item.size, item.angle + age * 2.8, item.color);
        });
        output.restore();
        if (cleared) sparkle(output, LEAF_PILES[index].x, LEAF_PILES[index].y - 12 - age * 20, .9, Math.sin(age * Math.PI));
      });
      const assisting = sweptByAssist && now - sweptByAssist.time < 610 && !reducedMotion ? sweptByAssist : null;
      if (pointer || assisting) {
        const origin = pointer ?? assisting!.point;
        const side = assisting ? easeOut((now - assisting.time) / 610) * 57 : 0;
        broom(output, { x: origin.x + side, y: origin.y }, -.49 + side * .014);
      }
    }
    if (id === "water") {
      FLOWERS.forEach((point, index) => {
        const age = bloomAt[index] < 0 || reducedMotion ? 1 : easeOut((now - bloomAt[index]) / 570);
        const blooming = bloomAt[index] < 0 ? growth[index] * .28 : .28 + .72 * age;
        plant(output, point, index, blooming, reducedMotion ? 0 : time);
        if (age < 1) {
          sparkle(output, point.x - 32 - age * 11, point.y - 72 - age * 21, .7, Math.sin(Math.PI * age));
          sparkle(output, point.x + 37 + age * 12, point.y - 45 - age * 48, .72, Math.sin(Math.PI * age));
        }
      });
      if (requestedWater >= 0 && bloomAt[requestedWater] < 0) wateringCan(output, FLOWERS[requestedWater], time, reducedMotion);
    }
    if (waterArea) {
      output.save();
      output.clip(waterArea);
      fish.forEach(swimmer => koi(output, swimmer, time, reducedMotion));
      const age = lastFeed ? (now - lastFeed.time) / 1000 : 4;
      if (lastFeed && age < 2.9) {
        const { point } = lastFeed;
        for (let i = 0; i < 3; i++) {
          const phase = (age - i * .20) / 1.6;
          if (phase >= 0 && phase <= 1) ripple(output, point.x, point.y, 9 + 66 * phase, (1 - phase) * .66);
        }
        for (let i = 0; i < 10; i++) {
          const alpha = clamp01((1.7 - age - i * .043) / .49);
          if (alpha <= 0) break;
          const distance = 4 + i * 2.3;
          output.save();
          output.globalAlpha = alpha;
          oval(output, point.x + Math.sin(i * 2.42) * distance, point.y + Math.cos(i * 2.42) * distance * .6, 2.6, 1.9, i % 2 ? "#c2884d" : "#f0d29b");
          output.restore();
        }
      }
      output.restore();
      if (foliage) output.drawImage(foliage, 0, 0);
    }
  }

  function animate(now: number) {
    frame = 0;
    const elapsed = Math.min(.065, Math.max(0, (now - last) / 1000));
    last = now;
    if (id === "water" && requestedWater >= 0 && bloomAt[requestedWater] < 0) {
      const active = requestedWater;
      growth[active] = clamp01(growth[active] + elapsed / .54);
      if (growth[active] === 1) {
        bloomAt[active] = now;
        requestedWater = -1;
        assistWater = false;
        award(now);
      }
    }
    if (id === "feed") moveFish(now, elapsed);
    paint(now);
    if (finishedAt && !notified && now >= finishedAt) { notified = true; onReady(); }
    const recentFeed = lastFeed && now - lastFeed.time < 2800;
    const recentSweep = [...removedPiles.values()].some(pile => now - pile.time < 740);
    const recentBloom = bloomAt.some(time => time >= 0 && now - time < 590);
    if (requestedWater >= 0 || !notified && finishedAt || id === "feed" && (!reducedMotion || recentFeed)
      || !reducedMotion && (recentBloom || recentSweep)) frame = requestAnimationFrame(animate);
  }

  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(animate);
  }

  function sweep(from: DutyPoint, point: DutyPoint) {
    if (done >= DUTY_TOTALS.sweep) return;
    pointer = point;
    const dx = point.x - from.x;
    const dy = point.y - from.y;
    const distance = Math.hypot(dx, dy);
    if (distance >= 5) {
      const time = performance.now();
      LEAF_PILES.forEach((pile, index) => {
        if (removedPiles.has(index) || distanceToSegment(pile, from, point) > 41) return;
        removedPiles.set(index, { time, x: dx / distance, y: dy / distance });
        award(time);
      });
    }
    wake();
  }

  function water(point: DutyPoint | null) {
    if (assistWater) return;
    requestedWater = point ? closestFlower(point) : -1;
    if (requestedWater >= 0 && bloomAt[requestedWater] >= 0) requestedWater = -1;
    wake();
  }

  function feed(point: DutyPoint) {
    if (done >= DUTY_TOTALS.feed) return;
    if (((point.x - 328) / 246) ** 2 + ((point.y - 229) / 114) ** 2 > 1) return;
    const now = performance.now();
    if (lastFeed && now - lastFeed.time < 420) return;
    lastFeed = { point, time: now };
    award(now);
    wake();
  }

  function assist() {
    if (done >= DUTY_TOTALS[id]) return;
    if (id === "sweep") {
      const index = LEAF_PILES.findIndex((_, position) => !removedPiles.has(position));
      const point = LEAF_PILES[index];
      const time = performance.now();
      removedPiles.set(index, { time, x: .87, y: -.30 });
      sweptByAssist = { point, time };
      award(time);
      wake();
    } else if (id === "water") {
      if (assistWater) return;
      requestedWater = bloomAt.findIndex(time => time < 0);
      assistWater = true;
      wake();
    } else feed(FEED_POINTS[done]);
  }

  if (id === "feed" && reducedMotion) moveFish(last, 0);
  paint(last);
  if (id === "feed" && !reducedMotion) wake();
  return {
    sweep,
    water,
    feed,
    assist,
    pointer(next: DutyPoint | null) { pointer = next; wake(); },
    dispose() { if (frame) cancelAnimationFrame(frame); },
  };
}
