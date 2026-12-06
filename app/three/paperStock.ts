import * as THREE from "three";

/**
 * 云间寺纸艺方案
 * 山寺晨光，朱泥色纸偶是近景主角。暖白卡纸作面，纤维宣纸作建筑和庭院印张。
 * 纸色 #f6e9cf，苔纸 #b1b48a，瓦墨 #395d59，梁柱 #a1513f，僧衣 #bc7248，
 * 描金 #ccaa6c，藤叶 #728862，池青 #67968a，锦鲤 #cf715b，切边 #79513b。
 * 暖侧光约 50°。地图用 40° 镜头、约 48° 俯角，沿莲纹步道引向大殿。内景和动作保留独立镜头。
 * 手机 320px 起，桌面全屏。保持互动点和人物清晰，远山分层递淡，避免手机全屏虚化。
 * 石铺庭院、山门覆纸檐边、莲池、折纸花瓣和插片松树。小和尚约 1.4 单位高，僧衣有 12 道折面。
 * 纸偶围绕原有关节转动，保留灯笼、鱼儿、飘云及指定殿内香烟，庭院 12 片纸瓣随风缓落。
 * 纸面哑光、深切边与受光亮唇；不加塑料高光。沿用游戏原声。
 */
export function paperRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

let stock: THREE.DataTexture | undefined;
let stockUsers = 0;

export function acquirePaperGrain() {
  if (!stock) {
    const size = 128, random = paperRandom(1887);
    const pixels = new Uint8Array(size * size * 4);
    const stamp = (x: number, y: number, value: number) => {
      const i = (((y + size) % size) * size + (x + size) % size) * 4;
      pixels.set([value, Math.max(0, value - 2), Math.max(0, value - 6), 255], i);
    };
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      stamp(x, y, 245 + Math.round((random() - .5) * 16 + 3 * Math.sin(y * .147 + Math.cos(x * .196))));
    }
    for (let i = 0; i < 580; i++) {
      const x = Math.floor(random() * size), y = Math.floor(random() * size);
      const length = 1 + Math.floor(random() * 5), shade = i % 5 === 0 ? 217 : 233;
      for (let step = 0; step < length; step++) stamp(x + step, y + (step >> 1), shade + step * 2);
    }
    stock = new THREE.DataTexture(pixels, size, size);
    stock.name = "云间寺·暖白卡纸纤维";
    stock.colorSpace = THREE.SRGBColorSpace;
    stock.wrapS = stock.wrapT = THREE.RepeatWrapping;
    stock.magFilter = THREE.LinearFilter;
    stock.minFilter = THREE.LinearMipmapLinearFilter;
    stock.generateMipmaps = true;
    stock.flipY = true;
    stock.anisotropy = 2;
    stock.needsUpdate = true;
  }
  const texture = stock;
  stockUsers++;
  let released = false;
  return {
    texture,
    dispose() {
      if (released) return;
      released = true;
      if (--stockUsers === 0) {
        texture.dispose();
        stock = undefined;
      }
    },
  };
}

/** Keep the existing animation materials mutable, with a diffuse cardstock finish. */
export function finishPaper(surface: THREE.MeshStandardMaterial, stock?: THREE.Texture) {
  surface.roughness = 1;
  surface.metalness = 0;
  surface.envMapIntensity = 0;
  if (!surface.map && stock && !surface.transparent) surface.map = stock;
  return surface;
}

export function finishPaperGroup(group: THREE.Object3D, texture: THREE.Texture) {
  group.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    for (const surface of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!(surface instanceof THREE.MeshStandardMaterial)) continue;
      finishPaper(surface, object.geometry.hasAttribute("uv") ? texture : undefined);
    }
  });
}

export function makePaperPrint(size: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  if (typeof document === "undefined") return undefined;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return undefined;
  paint(ctx);
  const random = paperRandom(63823 + size);
  ctx.lineWidth = .65;
  for (let i = 0; i < size * 18; i++) {
    const x = random() * size, y = random() * size, length = .4 + random() * 3.2;
    ctx.strokeStyle = i % 4 === 0 ? "rgba(68,42,24,.15)" : "rgba(255,248,225,.21)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y + (random() - .5) * .93);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/** A die-cut layer, with finished front/back UVs and a printed stock edge. */
export function cutPaperGeometry(shape: THREE.Shape, depth: number) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 5 });
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox!;
  const points = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  const colors: number[] = [];
  const normals = geometry.getAttribute("normal");
  for (let vertex = 0; vertex < points.count; vertex++) {
    const edge = Math.abs(normals.getZ(vertex)) < .6;
    const light = edge ? normals.getY(vertex) > .12 ? .95 : .49 : normals.getZ(vertex) > 0 ? 1 : .89;
    uv.setXY(vertex, (points.getX(vertex) - bounds.min.x) / Math.max(.001, bounds.max.x - bounds.min.x),
      (points.getY(vertex) - bounds.min.y) / Math.max(.001, bounds.max.y - bounds.min.y));
    colors.push(light, light * (edge ? .88 : 1), light * (edge ? .75 : 1));
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}
