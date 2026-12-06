import * as THREE from "three";
import { cutPaperGeometry, finishPaper, makePaperPrint, paperRandom } from "./paperStock";

const boughs = [
  { x: .30, y: .33, w: .27, h: .25, tilt: -.33 },
  { x: .70, y: .29, w: .25, h: .24, tilt: .37 },
  { x: .48, y: .17, w: .27, h: .16, tilt: -.12 },
  { x: .54, y: .45, w: .31, h: .19, tilt: .18 },
];

function branchPrint(ctx: CanvasRenderingContext2D, size: number, inks: string[], specimen: number) {
  const random = paperRandom(76183 + specimen * 291);
  const leaf = (cx: number, cy: number, r: number, h: number, angle: number, ink: string, midrib = true) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-r, h * .16);
    ctx.quadraticCurveTo(-r * .42, -h, r, -h * .10);
    ctx.quadraticCurveTo(r * .55, h, -r, h * .16);
    ctx.shadowColor = "#3e34274b";
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = ink;
    ctx.fill();
    ctx.shadowColor = "transparent";
    if (midrib) {
      ctx.strokeStyle = "#f0e5b68c";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-r * .7, h * .10);
      ctx.quadraticCurveTo(.09 * r, -.28 * h, r * .72, -.15 * h);
      ctx.stroke();
    }
    ctx.restore();
  };
  ctx.fillStyle = inks[0];
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.scale(size, size);
  ctx.fillStyle = "#684638";
  ctx.beginPath();
  ctx.moveTo(.405, 1);
  ctx.bezierCurveTo(.49, .84, .48, .65, .50, .54);
  ctx.lineTo(.27, .38);
  ctx.quadraticCurveTo(.40, .45, .51, .51);
  ctx.lineTo(.67, .34);
  ctx.quadraticCurveTo(.55, .54, .55, .67);
  ctx.lineTo(.59, 1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#bd9369";
  ctx.lineWidth = .014;
  ctx.beginPath();
  ctx.moveTo(.452, 1);
  ctx.bezierCurveTo(.525, .81, .496, .63, .537, .54);
  ctx.stroke();
  ctx.restore();
  boughs.forEach((tier, i) => {
    leaf(tier.x * size, tier.y * size, tier.w * size, tier.h * size, tier.tilt, inks[i % 2 + 1], false);
    for (let j = 0; j < 14; j++) {
      const angle = j * 2.39996;
      const distance = .11 + Math.sqrt(j / 14) * .76;
      const r = (specimen % 2 === 0 ? 19 : 15) + random() * 9;
      const x = (tier.x + Math.cos(angle) * tier.w * distance) * size;
      const y = (tier.y + Math.sin(angle) * tier.h * .62 * distance) * size;
      leaf(x, y, r, r * (.39 + specimen * .10), Math.sin(j * 2) * .88 + tier.tilt, inks[1 + (j + i + specimen) % (inks.length - 1)]);
    }
  });
}

function treeCut(profile: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-.29, 0);
  shape.lineTo(-.20, 1.40);
  shape.quadraticCurveTo(-1.40, 1.34, -1.53, 1.87);
  shape.quadraticCurveTo(-1.84, 2.21, -1.30, 2.49);
  shape.quadraticCurveTo(-1.67, 2.77, -1.10, 3.04);
  shape.quadraticCurveTo(-1.09, 3.36, -.58, 3.34 + .06 * profile);
  shape.quadraticCurveTo(-.61, 3.76, -.09, 3.76 + .08 * profile);
  shape.quadraticCurveTo(.35, 3.94, .61, 3.57);
  shape.quadraticCurveTo(1.25, 3.64, 1.22, 3.16);
  shape.quadraticCurveTo(1.79, 3.11, 1.61, 2.58);
  shape.quadraticCurveTo(1.86, 2.28, 1.40, 2.04);
  shape.quadraticCurveTo(1.49, 1.61, .82, 1.58);
  shape.quadraticCurveTo(.58, 1.30, .22, 1.43);
  shape.lineTo(.30, 0);
  shape.closePath();
  return cutPaperGeometry(shape, .067);
}

/** Printed ground and crossed botanical pieces share a compact set of stock textures. */
export function createPaperCourtyard() {
  const surfaces: THREE.MeshStandardMaterial[] = [];
  const textures: THREE.Texture[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const print = (size: number, painter: (ctx: CanvasRenderingContext2D) => void) => {
    const texture = makePaperPrint(size, painter);
    if (texture) textures.push(texture);
    return texture;
  };
  const stocks = [
    ["#52735a", "#4c6952", "#729064", "#9b9b65", "#5f805f", "#b6aa73"],
    ["#977358", "#9d7055", "#b28762", "#daa37f", "#a37f5e", "#d6b98a"],
    ["#465f55", "#3f6053", "#617954", "#778858", "#527d66", "#a6a36d"],
    ["#857947", "#797a4c", "#99955a", "#c4aa68", "#a7a065", "#d0b87a"],
  ];
  const cards = stocks.map((inks, i) => {
    const geometry = treeCut(i);
    const texture = print(384, ctx => branchPrint(ctx, 384, inks, i));
    const surface = finishPaper(new THREE.MeshStandardMaterial({
      color: texture ? "#fff8e9" : inks[1], map: texture ?? null, vertexColors: true,
    }));
    geometries.push(geometry);
    surfaces.push(surface);
    return { geometry, surface };
  });

  const tiles = print(256, ctx => {
    ctx.fillStyle = "#d0c4a8";
    ctx.fillRect(0, 0, 256, 256);
    const random = paperRandom(464656);
    for (let row = 0; row < 4; row++) for (let column = -1; column < 4; column++) {
      const x = column * 64 + row % 2 * 32, y = row * 64;
      const shade = ["#f8edd5", "#ebddc0", "#f0e2c9", "#e6d6b9"][Math.floor(random() * 4)];
      ctx.fillStyle = shade;
      ctx.fill(new Path2D(`M${x + 2} ${y + 2} L${x + 60} ${y + 2} L${x + 63} ${y + 7} L${x + 62} ${y + 59} L${x + 57} ${y + 62} L${x + 4} ${y + 62} L${x + 2} ${y + 56}Z`));
      ctx.fillStyle = "#fff4db";
      ctx.fillRect(x + 6, y + 3, 50, 1.5);
      ctx.fillStyle = "#b9a78d49";
      ctx.fillRect(x + 7, y + 59, 50, 2);
    }
  });
  tiles?.repeat.set(4, 4);
  const path = print(256, ctx => {
    ctx.fillStyle = "#ecdfc7";
    ctx.fillRect(0, 0, 256, 256);
    for (const [x, width, tone] of [[0, 16, "#b09d78"], [240, 16, "#b09d78"], [19, 5, "#f9edd4"], [232, 5, "#f9edd4"]] as const) {
      ctx.fillStyle = tone;
      ctx.fillRect(x, 0, width, 256);
    }
    for (const [y, tone] of [[2, "#a790685d"], [6, "#f8ebd4"], [248, "#c4ad8c55"]] as const) {
      ctx.fillStyle = tone;
      ctx.fillRect(18, y, 220, 3);
    }
    for (const x of [27, 216]) for (let y = 0; y < 256; y += 32) {
      ctx.strokeStyle = "#b4a17e";
      ctx.lineWidth = 2;
      ctx.stroke(new Path2D(`M${x} ${y + 28}v-22h14v15h-9v-8h5`));
    }
    ctx.translate(128, 128);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "#a98d6366";
    ctx.fillStyle = "#f2e6cc";
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 47, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#a98d6388";
    ctx.stroke(new Path2D("M0 -31Q-22-14-8 10Q-23-4-24 2Q-18 20 0 20Q18 20 24 2Q23-4 8 10Q22-14 0-31ZM-13 25H13"));
  });
  path?.repeat.set(1, 8);
  const ground = print(256, ctx => {
    ctx.fillStyle = "#eeead2";
    ctx.fillRect(0, 0, 256, 256);
    const random = paperRandom(1834531);
    for (let i = 0; i < 83; i++) {
      const x = random() * 256, y = random() * 256;
      const r = 2 + random() * 9;
      ctx.fillStyle = i % 2 ? "#a4936d22" : "#f6f2da80";
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy, r, r * .38, .35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  ground?.repeat.set(26, 21);
  const roof = print(256, ctx => {
    ctx.fillStyle = "#e7e5d0";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) {
      const y = i * 32;
      ctx.fillStyle = i % 2 ? "#b2b8a9" : "#c2c5b5";
      ctx.fillRect(0, y + 27, 256, 5);
      ctx.fillStyle = "#faf2d9";
      ctx.fillRect(0, y + 1, 256, 2);
      for (let x = i % 2 * 16; x < 256; x += 32) ctx.fillRect(x, y + 4, 1.6, 21);
    }
  });
  const water = print(256, ctx => {
    ctx.fillStyle = "#dcf0dc";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 15; y < 256; y += 25) {
      const x = 16 + (y * 17) % 180;
      ctx.lineWidth = y % 3 === 0 ? 2.5 : 1.3;
      ctx.strokeStyle = y % 2 ? "#f2f5dc" : "#8ab7a6";
      ctx.beginPath();
      ctx.moveTo(x - 13, y);
      ctx.bezierCurveTo(x + 8, y + 8, x + 35, y - 7, x + 49, y);
      ctx.stroke();
    }
  });
  return {
    tiles, path, ground, roof, water,
    tree(variant: number) {
      const group = new THREE.Group();
      group.name = "花枝插片";
      for (let side = 0; side < 2; side++) {
        const card = cards[variant % cards.length];
        const mesh = new THREE.Mesh(card.geometry, card.surface);
        mesh.rotation.y = .33 + variant * .42 + side * Math.PI / 2;
        mesh.scale.set(side ? .88 : 1, side ? .96 : 1, 1);
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      }
      return group;
    },
    dispose() {
      geometries.forEach(geometry => geometry.dispose());
      surfaces.forEach(surface => surface.dispose());
      textures.forEach(texture => texture.dispose());
    },
  };
}

/** Broad, overlapping paper ridges, with the highest line on the farthest layer. */
export function paperRidgeGeometry(profile: number, depth: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-1, 0);
  shape.quadraticCurveTo(-.68, .20, -.48, .54 + profile * .06);
  shape.quadraticCurveTo(-.31, .69 + profile * .05, -.15, .37);
  shape.quadraticCurveTo(-.06, .28, .09, .55);
  shape.quadraticCurveTo(.33, 1.05 - profile * .08, .50, .72);
  shape.quadraticCurveTo(.73, .32, 1, 0);
  shape.closePath();
  return cutPaperGeometry(shape, depth);
}
