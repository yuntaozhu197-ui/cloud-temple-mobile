import type { RubbingId } from "./rubbingData";

const SIZE = 600;
const INK = "#392f29";
const LIGHT_INK = "#625247";
const DARK_INK = "#2d2521";
const prints = new Map<RubbingId, HTMLCanvasElement>();

function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function fill(ctx: CanvasRenderingContext2D, outline: string, ink: string | CanvasGradient = INK) {
  ctx.fillStyle = ink;
  ctx.fill(new Path2D(outline));
}

function stroke(ctx: CanvasRenderingContext2D, outline: string, width: number, ink = INK) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D(outline));
}

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, ink = INK, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = ink;
  ctx.fill();
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, width: number, ink = INK) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.lineWidth = width;
  ctx.strokeStyle = ink;
  ctx.stroke();
}

function cut(ctx: CanvasRenderingContext2D, draw: () => void, opacity = .89) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.globalAlpha = opacity;
  draw();
  ctx.restore();
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, mirror = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(mirror ? -scale : scale, scale);
  stroke(ctx, "M-35 4 C-24 4-26-7-19-10 C-13-12-8-8-8-4 C-11 0-15-1-16-4 M-25 9 C-13 9-8 3-2-2 C8-13 17-15 24-9 C31-3 29 4 22 7 C16 10 11 5 14 1 C16-1 21-1 22 2 M-24 15 C-12 15-4 13 3 8 C10 14 24 17 35 13", 2.25);
  ctx.restore();
}

function bellPrint(ctx: CanvasRenderingContext2D) {
  const metal = ctx.createLinearGradient(140, 212, 430, 435);
  metal.addColorStop(0, "#534439");
  metal.addColorStop(.30, DARK_INK);
  metal.addColorStop(.64, INK);
  metal.addColorStop(1, "#57473c");

  // The ring is carried by two curved crown shoulders, above a flared bronze body.
  fill(ctx, "M286 159 Q275 143 282 120 Q286 103 302 99 Q318 97 327 112 Q335 128 318 159 L312 171 H291Z", DARK_INK);
  fill(ctx, "M270 164 C258 151 249 148 247 140 Q246 129 254 127 Q261 142 279 144 Q283 143 286 137 L294 160 L286 175Z", INK);
  fill(ctx, "M319 147 Q338 141 344 128 Q353 128 353 137 Q348 153 327 168 L314 175Z", INK);
  fill(ctx, "M274 167 Q300 151 327 168 Q354 181 371 205 C389 228 391 267 402 303 Q415 346 451 391 L468 419 Q472 430 457 441 Q398 471 300 472 Q202 473 143 441 Q128 430 134 419 L151 391 Q184 350 198 304 C210 268 212 230 230 205 Q247 181 274 167Z", metal);
  fill(ctx, "M136 417 Q205 447 300 447 Q397 448 466 417 L470 428 Q470 442 443 452 Q390 477 299 478 Q209 478 155 453 Q130 442 132 429Z", DARK_INK);
  fill(ctx, "M275 471 Q294 480 324 472 Q318 487 306 491 Q288 492 278 480Z", LIGHT_INK);

  cut(ctx, () => {
    fill(ctx, "M295 146 Q288 132 294 121 Q300 111 308 117 Q315 123 305 147Z");
    stroke(ctx, "M245 204 Q300 182 355 204 M230 216 Q300 191 370 216 M226 222 Q299 198 374 222 M218 243 Q301 223 382 243 M213 264 Q300 250 389 264", 2.8);
    stroke(ctx, "M163 389 Q300 431 438 390 M152 405 Q302 451 449 405 M140 420 Q301 474 460 420 M146 436 Q301 482 454 436", 3.8);
    stroke(ctx, "M224 273 Q218 324 199 368 M379 273 Q388 325 408 367", 2.6);
    stroke(ctx, "M235 272 Q229 324 212 364 M367 274 Q374 324 395 368", 1.2);
    cloud(ctx, 242, 234, .39);
    cloud(ctx, 281, 227, .42, true);
    cloud(ctx, 321, 227, .42);
    cloud(ctx, 360, 235, .39, true);
    cloud(ctx, 204, 390, .45);
    cloud(ctx, 247, 400, .46, true);
    cloud(ctx, 300, 404, .57);
    cloud(ctx, 352, 400, .46, true);
    cloud(ctx, 395, 390, .45);
    ring(ctx, 300, 326, 54, 53, 3.1);
    ring(ctx, 300, 326, 46, 45, 1.25);
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const x = 300 + Math.cos(angle) * 50;
      const y = 326 + Math.sin(angle) * 49;
      oval(ctx, x, y, 1.15, 1.1);
    }
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(300, 339);
      ctx.rotate(i * .41);
      stroke(ctx, "M0 3 Q-18-12 0-38 Q17-14 0 3", 2.4);
      stroke(ctx, "M0-3 Q-5-12 0-27", 1.2);
      ctx.restore();
    }
    stroke(ctx, "M267 349 Q299 375 333 349 M277 355 Q300 369 322 355 M260 370 Q278 366 290 372 T321 372 Q330 368 339 370", 2.1);
    for (const direction of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = 300 + direction * (70 + i * 4.2);
        const y = 289 + i * 17;
        oval(ctx, x, y, 2.3, 2.3);
      }
    }
  });

  stroke(ctx, "M127 399 Q122 403 117 415 M472 399 Q479 408 483 421 M127 443 Q134 451 146 454 M459 452 Q469 447 474 442", 1.65, "#624f416b");
  cloud(ctx, 156, 323, .59, true);
  cloud(ctx, 443, 322, .59);
  cloud(ctx, 121, 351, .32);
  cloud(ctx, 478, 349, .33, true);
}

function pagodaRoof(ctx: CanvasRenderingContext2D, y: number, upper: number, spread: number, height: number) {
  const left = 300 - spread;
  const right = 300 + spread;
  fill(ctx, `M${300 - upper} ${y - height} Q${300 - upper - 8} ${y - 8} ${left + 8} ${y + 1} L${left} ${y - 4} Q${left - 5} ${y + 7} ${left + 8} ${y + 10} Q300 ${y + 20} ${right - 8} ${y + 10} Q${right + 5} ${y + 7} ${right} ${y - 4} L${right - 8} ${y + 1} Q${300 + upper + 8} ${y - 8} ${300 + upper} ${y - height}Z`, DARK_INK);
  cut(ctx, () => {
    stroke(ctx, `M${left + 10} ${y + 6} Q300 ${y + 15} ${right - 10} ${y + 6}`, 1.8);
    const tiles = Math.round(spread / 8);
    for (let i = 1; i < tiles; i++) {
      const fraction = (i / tiles - .5) * 2;
      const x1 = 300 + fraction * upper;
      const x2 = 300 + fraction * (spread - 6);
      const y1 = y - height + Math.abs(fraction) * 4;
      const y2 = y + 5 + 2 * (1 - Math.abs(fraction));
      stroke(ctx, `M${x1} ${y1} Q${(x1 + x2) * .5 - 1} ${y - 3} ${x2} ${y2}`, 1.15);
    }
  }, .69);
}

function rockLines(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, mirror = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(mirror ? -scale : scale, scale);
  stroke(ctx, "M-61 16 Q-40 12-35-1 Q-29-15-15-14 L-4-23 Q3-27 13-20 L23-10 Q36-7 39 3 L61 10 M-40 16 Q-22 12-20 3 Q-14-5-7-4 M-4 7 L5-9 L14-13 M16 14 Q28 6 34 11", 2, LIGHT_INK);
  ctx.restore();
}

function pagodaPrint(ctx: CanvasRenderingContext2D) {
  const plaque = "M159 497 Q153 478 156 456 L163 199 Q163 163 177 149 Q198 125 231 115 Q257 101 300 94 Q340 101 368 114 Q403 125 426 152 Q437 170 438 199 L445 453 Q451 476 443 497 Q392 514 300 513 Q206 513 159 497Z";
  const stone = ctx.createLinearGradient(150, 140, 430, 470);
  stone.addColorStop(0, "#93806e45");
  stone.addColorStop(.48, "#86736329");
  stone.addColorStop(1, "#4c3d315e");
  fill(ctx, plaque, stone);
  stroke(ctx, plaque, 5, "#4b3d319c");
  stroke(ctx, "M170 485 L174 198 Q173 166 190 152 Q228 119 300 106 Q370 119 410 152 Q427 174 427 201 L433 485 Q380 501 300 500 Q214 500 170 485Z", 2.2, "#634f4399");
  stroke(ctx, "M161 202 L169 195 L166 178 M443 416 L436 408 L442 394 M177 499 L192 494 L197 498 M419 132 L421 141 L429 145", 2.7, "#4c3d31ad");

  ctx.save();
  ctx.globalAlpha = .63;
  cloud(ctx, 214, 171, .48);
  cloud(ctx, 384, 173, .52, true);
  cloud(ctx, 222, 202, .33, true);
  cloud(ctx, 397, 197, .38);
  rockLines(ctx, 212, 459, .57, true);
  rockLines(ctx, 387, 453, .65);
  ctx.restore();

  fill(ctx, "M294 170 L294 153 Q291 150 292 145 Q294 138 298 138 L298 128 L302 128 L302 138 Q307 138 308 145 Q309 150 306 153 L306 170 L315 175 L285 175Z", DARK_INK);
  for (const [y, width] of [[158, 10], [163, 12], [169, 15]]) oval(ctx, 300, y, width, 2.1);
  const tiers = [
    { y: 190, upper: 13, spread: 37, height: 15, wall: 25 },
    { y: 229, upper: 21, spread: 51, height: 16, wall: 33 },
    { y: 272, upper: 28, spread: 64, height: 19, wall: 43 },
    { y: 319, upper: 39, spread: 80, height: 20, wall: 55 },
    { y: 370, upper: 50, spread: 100, height: 22, wall: 69 },
  ];
  for (const [index, tier] of tiers.entries()) {
    const { y, wall } = tier;
    const nextTier = tiers[index + 1];
    const bottom = nextTier ? nextTier.y - nextTier.height : 425;
    const top = y + 9;
    const start = 300 - wall;
    const end = 300 + wall;
    fill(ctx, `M${start} ${top} H${end} L${end + 2} ${bottom} H${start - 2}Z`, LIGHT_INK);
    fill(ctx, `M${start} ${top} H${start + 8} V${bottom} H${start - 2}Z M${end - 8} ${top} H${end} L${end + 2} ${bottom} H${end - 8}Z`, DARK_INK);
    const doorWidth = index === 4 ? 13 : 5.6 + index * 1.4;
    cut(ctx, () => {
      stroke(ctx, `M${start + 4} ${top + 1} V${bottom} M${end - 4} ${top + 1} V${bottom}`, 1.65);
      const doorFloor = bottom - 5;
      const doorTop = top + 3 + index * .8;
      fill(ctx, `M${300 - doorWidth} ${doorFloor} V${doorTop + 5} Q300 ${doorTop - 4} ${300 + doorWidth} ${doorTop + 5} V${doorFloor}Z`);
      for (let brick = 0; brick < 3; brick++) {
        const y2 = top + 3 + brick * (bottom - top - 5) / 3;
        stroke(ctx, `M${start + 9} ${y2} H${281 - index * 2} M${319 + index * 2} ${y2} H${end - 9}`, 1.15);
      }
      if (index === 4) {
        stroke(ctx, "M278 418V402Q301 381 322 402V418 M287 418H313 M277 409H266 M322 409H334 M252 386L254 415 M347 386L345 415", 2.1);
      }
    }, .79);
  }
  for (const tier of tiers) pagodaRoof(ctx, tier.y, tier.upper, tier.spread, tier.height);
  fill(ctx, "M226 422 Q300 430 374 422 L383 434 L409 439 L413 449 Q300 453 187 449 L190 439 L215 434Z", DARK_INK);
  fill(ctx, "M181 452 Q300 457 419 452 L431 461 L421 468 Q300 473 179 468 L169 461Z", INK);
  cut(ctx, () => {
    stroke(ctx, "M217 432 Q301 440 383 432 M199 442 Q300 448 400 442 M183 458 Q300 465 418 458", 1.55);
    for (let i = -4; i <= 4; i++) stroke(ctx, `M${300 + i * 20} 443v4 M${303 + i * 23} 458v5`, 1.2);
  }, .68);
  rockLines(ctx, 225, 483, .62);
  rockLines(ctx, 373, 480, .63, true);
  stroke(ctx, "M201 471 Q205 451 193 428 Q210 444 211 460 M201 461 Q193 454 183 454 M205 453 Q219 450 221 438 M395 465 Q400 448 413 435 M399 454 Q391 446 391 439", 2.15, LIGHT_INK);
}

function rimPetal(ctx: CanvasRenderingContext2D, split: boolean) {
  stroke(ctx, "M0-21 C-18-34-24-61-15-82 Q-7-102 0-111 Q7-101 16-82 C24-60 17-35 0-21Z", 2.9);
  if (split) stroke(ctx, "M0-34 Q-12-53-5-76 Q-4-81 0-89 Q5-77 5-66 Q4-53 0-46", 1.45);
}

function libraryPrint(ctx: CanvasRenderingContext2D) {
  // Full-front lotus roof tile with the sweep of the adjoining eave behind it.
  const clay = ctx.createLinearGradient(150, 153, 422, 438);
  clay.addColorStop(0, "#55473c");
  clay.addColorStop(.43, DARK_INK);
  clay.addColorStop(1, "#483a31");
  fill(ctx, "M100 266 Q145 249 174 216 Q207 179 230 129 Q260 127 289 151 Q253 228 188 278 Q153 307 121 306 Q99 293 100 266Z", LIGHT_INK);
  fill(ctx, "M276 149 Q309 113 357 124 Q432 177 458 213 Q479 243 507 267 L499 310 Q446 291 401 240 Q349 186 276 149Z", LIGHT_INK);
  cut(ctx, () => {
    stroke(ctx, "M114 273 Q214 236 242 138 M118 292 Q220 259 262 139 M138 303 Q240 262 279 150 M345 134 Q411 166 442 210 Q478 253 498 271 M331 140 Q401 186 429 218 Q472 263 503 285 M309 146 Q362 178 419 232 Q460 272 500 298", 2.1);
    for (let i = 0; i < 5; i++) {
      stroke(ctx, `M${140 + i * 13} ${267 - i * 12}l11 13 M${407 + i * 13} ${200 + i * 13}l-13 12`, 1.4);
    }
  }, .71);

  oval(ctx, 300, 318, 160, 155, DARK_INK);
  ctx.fillStyle = clay;
  ctx.beginPath();
  ctx.ellipse(300, 306, 157, 150, 0, 0, Math.PI * 2);
  ctx.fill();
  ring(ctx, 300, 307, 157, 150, 2, "#5b493c");

  cut(ctx, () => {
    ring(ctx, 300, 305, 149, 143, 4.5);
    ring(ctx, 300, 305, 138, 132, 1.5);
    ring(ctx, 300, 305, 124, 119, 2.15);
    ring(ctx, 300, 305, 118, 113, 1);
    for (let i = 0; i < 48; i++) {
      const angle = (i / 48) * Math.PI * 2;
      ctx.save();
      ctx.translate(300 + Math.sin(angle) * 132, 305 - Math.cos(angle) * 126);
      ctx.rotate(angle);
      oval(ctx, 0, 0, 2.05, 3.95);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(300, 305);
    ctx.scale(1, .96);
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 4);
      rimPetal(ctx, true);
      ctx.restore();
      ctx.save();
      ctx.rotate((i + .5) * Math.PI / 4);
      ctx.scale(.59, .72);
      stroke(ctx, "M0-31 Q-15-63 0-106 Q14-65 0-31Z", 2.4);
      ctx.restore();
    }
    ring(ctx, 0, 0, 25, 25, 2.9);
    ring(ctx, 0, 0, 19.5, 19.5, 1.2);
    oval(ctx, 0, 0, 4.1, 4.6);
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      oval(ctx, Math.sin(angle) * 11.5, -Math.cos(angle) * 11.5, 1.75, 2.8, INK, angle);
    }
    ctx.restore();
    stroke(ctx, "M183 426 Q281 510 415 425 M198 443 Q293 513 397 444", 2.2);
  });

  stroke(ctx, "M147 358 Q138 337 141 316 M446 356 Q455 339 458 316 M161 411 Q170 425 185 436 M403 443 Q422 432 436 413", 1.6, "#5f4d418e");
  cloud(ctx, 118, 385, .42, true);
  cloud(ctx, 480, 382, .41);
}

const painters: Record<RubbingId, (ctx: CanvasRenderingContext2D) => void> = {
  bell: bellPrint,
  pagoda: pagodaPrint,
  library: libraryPrint,
};

function addInkGrain(ctx: CanvasRenderingContext2D, seed: number) {
  const random = randomFrom(seed);
  cut(ctx, () => {
    for (let index = 0; index < 14500; index++) {
      const x = 80 + random() * 440;
      const y = 75 + random() * 450;
      const radius = .36 + random() * 1.16;
      ctx.fillStyle = index % 17 ? "#00000047" : "#000000a0";
      ctx.fillRect(x, y, radius * (.86 + random()), radius);
    }
    for (let index = 0; index < 170; index++) {
      const x = 127 + random() * 346;
      const y = 112 + random() * 381;
      stroke(ctx, `M${x} ${y}l${random() * 4} ${random() * 1.25}`, .68, "#00000066");
    }
  }, .82);
}

export function drawRubbingArtwork(ctx: CanvasRenderingContext2D, id: RubbingId, width: number, height: number) {
  const side = Math.min(width, height);
  if (side <= 0) return;
  let artwork = prints.get(id);
  if (!artwork) {
    artwork = document.createElement("canvas");
    artwork.width = SIZE * 2;
    artwork.height = SIZE * 2;
    const inkContext = artwork.getContext("2d");
    if (!inkContext) return;
    inkContext.scale(2, 2);
    painters[id](inkContext);
    addInkGrain(inkContext, id === "bell" ? 1827 : id === "pagoda" ? 2617 : 2941);
    prints.set(id, artwork);
  }
  ctx.drawImage(artwork, (width - side) / 2, (height - side) / 2, side, side);
}

export function drawRubbingPaper(ctx: CanvasRenderingContext2D, width: number, height: number) {
  if (width <= 0 || height <= 0) return;
  ctx.save();
  const paper = ctx.createLinearGradient(0, 0, width, height);
  paper.addColorStop(0, "#f8eed7");
  paper.addColorStop(.42, "#f3e6cc");
  paper.addColorStop(1, "#ecddbd");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  const random = randomFrom(32851);
  const scale = Math.min(width, height) / SIZE;
  for (let index = 0; index < 6600; index++) {
    const x = random() * width;
    const y = random() * height;
    const length = (.25 + random() ** 2 * 4.4) * scale;
    ctx.fillStyle = index % 4 ? "#88694b13" : "#fffff69e";
    ctx.fillRect(x, y, length, Math.max(.4, random() * scale));
  }
  ctx.restore();
}
