import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cutPaperGeometry } from "./paperStock";
import { paperRidgeGeometry } from "./paperCourtyard";
import { TEMPLE_BOUNDS } from "../templeLayout";

/** A broad, connected mountain supports the walking plane and the approach from the valley. */
export function createTempleMountain() {
  const group = new THREE.Group();
  group.name = "云间寺山峰 · 岩壁山腰与连绵山麓";
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const surface = (color: string, options: THREE.MeshStandardMaterialParameters = {}) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.97, flatShading: true, ...options });
    materials.add(material);
    return material;
  };
  const mountainMaterial = surface("#ffffff", { vertexColors: true });
  const ridgeMaterial = surface("#63877d");
  const exposedRock = surface("#b6b69a");
  const pineMaterials = ["#405d4e", "#657f62", "#83946c"].map(color => surface(color, { vertexColors: true }));
  const ledgeLeaves = ["#526b58", "#718666", "#9da577"].map(color => surface(color));
  const stone = surface("#cbbfa6");
  const pathMaterial = surface("#dfcda8");
  const distantMaterials = ["#648679", "#8ba59a", "#a7bdb0"].map(color => surface(color, { vertexColors: true }));
  const floweringLeaves = surface("#c29659");
  const cloudMaterials = [0.36, 0.24].map(opacity => {
    const material = new THREE.MeshBasicMaterial({ color: "#e6e8ce", transparent: true, opacity, depthWrite: false });
    materials.add(material);
    return material;
  });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
    geometries.add(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    group.add(mesh);
    return mesh;
  };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material) => add(new THREE.BoxGeometry(w, h, d), material, x, y, z);

  const segments = 96;
  const summitWidth = TEMPLE_BOUNDS.maxX + 4.5;
  const summitDepth = TEMPLE_BOUNDS.maxZ + 4.5;
  const levels = [
    { width: summitWidth, depth: summitDepth, y: -0.06 },
    { width: summitWidth + 3, depth: summitDepth + 3, y: -3.8 },
    { width: summitWidth + 10, depth: summitDepth + 10, y: -13 },
    { width: summitWidth + 20, depth: summitDepth + 19, y: -23 },
    { width: summitWidth + 37, depth: summitDepth + 34, y: -36 },
    { width: summitWidth + 61, depth: summitDepth + 51, y: -55 },
    { width: 164, depth: 136, y: -73 },
    { width: 220, depth: 182, y: -88 },
    { width: 360, depth: 300, y: -94 },
  ];
  const rings: THREE.Vector3[][] = [];
  const vertices: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const grassColor = new THREE.Color("#93a67c");
  const rockColor = new THREE.Color("#b7b396");
  const mossColor = new THREE.Color("#5f8472");
  for (const [levelIndex, level] of levels.entries()) {
    const ring: THREE.Vector3[] = [];
    for (let index = 0; index < segments; index++) {
      const angle = index / segments * Math.PI * 2;
      const c = Math.cos(angle), s = Math.sin(angle);
      const rectangularRadius = Math.max(Math.abs(c), Math.abs(s));
      const outline = 1.025 + 0.025 * Math.sin(angle * 7 + levelIndex * 0.45) + 0.018 * Math.sin(angle * 13 - levelIndex * 0.6);
      const shoulder = levelIndex > 1 ? 1 + 0.07 * Math.sin(angle * 5 + levelIndex * 0.8) : 1;
      const x = c / rectangularRadius * level.width * outline * shoulder;
      const z = s / rectangularRadius * level.depth * outline * shoulder;
      const y = level.y + (levelIndex === 0 ? 0 : Math.sin(angle * 6 + levelIndex * 1.3) * Math.min(levelIndex * 0.6, 2.8));
      const point = new THREE.Vector3(x, y, z);
      ring.push(point);
      vertices.push(x, y, z);
      const strata = .24 + (Math.sin(angle * 8 + levelIndex * 1.6) + 1) * .23;
      const color = levelIndex === 0 ? grassColor.clone() : rockColor.clone().lerp(mossColor, strata);
      color.multiplyScalar(0.94 + Math.sin(index * 2.3 + levelIndex) * 0.06);
      colors.push(color.r, color.g, color.b);
    }
    rings.push(ring);
  }
  for (let level = 0; level < levels.length - 1; level++) for (let index = 0; index < segments; index++) {
    const next = (index + 1) % segments;
    const a = level * segments + index, b = level * segments + next;
    const c = (level + 1) * segments + index, d = (level + 1) * segments + next;
    indices.push(a, b, c, b, d, c);
  }
  const center = vertices.length / 3;
  vertices.push(0, -0.06, 0);
  colors.push(grassColor.r, grassColor.g, grassColor.b);
  for (let index = 0; index < segments; index++) indices.push(center, (index + 1) % segments, index);
  const terrainGeometry = new THREE.BufferGeometry();
  terrainGeometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  terrainGeometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  terrainGeometry.setIndex(indices);
  terrainGeometry.computeVertexNormals();
  const terrain = add(terrainGeometry, mountainMaterial);
  terrain.name = "连续山体 · 山顶0至山麓负88";
  terrain.updateMatrixWorld(true);

  // Expose the cut core along the outer shoulders of the three nearest cardstock layers.
  for (const [layer, color] of [[0, "#d0c5a1"], [1, "#b4a98b"], [3, "#a4a38b"]] as const) {
    const edge = new Float32Array(segments * 18);
    for (let i = 0; i < segments; i++) {
      const point = rings[layer][i], next = rings[layer][(i + 1) % segments];
      const top = (p: THREE.Vector3) => [p.x * 1.0015, p.y + .02, p.z * 1.0015];
      const lip = (p: THREE.Vector3) => [p.x * 1.006, p.y - .38 - layer * .14, p.z * 1.006];
      edge.set([...top(point), ...top(next), ...lip(point), ...top(next), ...lip(next), ...lip(point)], i * 18);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(edge, 3));
    geometry.computeVertexNormals();
    add(geometry, surface(color, { side: THREE.DoubleSide }));
  }

  // Broad projecting rock ribs break the stepped silhouette into connected mountain faces.
  for (const direction of [-2.6, -1.4, 0.15, 0.95, 2.1]) {
    const positions: number[] = [];
    const faces: number[] = [];
    for (let section = 0; section < 5; section++) {
      const t = section / 4;
      const distance = 60 + t * 106;
      const spread = 5 + t * 15;
      const x = Math.cos(direction) * distance;
      const z = Math.sin(direction) * distance * 0.82;
      const y = -10 - t * 67;
      for (const side of [-1, 0, 1]) positions.push(x + Math.sin(direction) * spread * side, y + (side === 0 ? 5 : -3), z - Math.cos(direction) * spread * side);
    }
    for (let section = 0; section < 4; section++) for (let side = 0; side < 2; side++) {
      const a = section * 3 + side, b = a + 3;
      faces.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    add(geometry, ridgeMaterial);
  }

  const raycaster = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const terrainHeight = (x: number, z: number) => {
    raycaster.set(new THREE.Vector3(x, 15, z), down);
    return raycaster.intersectObject(terrain, false)[0]?.point.y ?? -80;
  };

  // The landscape staircase follows the actual slope instead of floating over it.
  const stairStart = TEMPLE_BOUNDS.maxZ + 1.1;
  const approachLength = stairStart - 23;
  box(0, -0.01, 23 + approachLength / 2, 4.4, 0.04, approachLength, pathMaterial);
  const stairPoints: THREE.Vector3[] = [];
  for (let step = 0; step < 140; step++) {
    const t = step / 139;
    const x = Math.sin(t * Math.PI * 3) * (5 + t * 17);
    const z = stairStart + t * 94;
    const y = terrainHeight(x, z) + 0.16;
    const direction = Math.atan2(Math.cos(t * Math.PI * 3) * Math.PI * 3 * (5 + t * 17) + Math.sin(t * Math.PI * 3) * 17, 94);
    const tread = box(x, y - 0.13, z, 3.6, 0.26, 1.02, stone);
    tread.rotation.y = direction;
    stairPoints.push(new THREE.Vector3(x, y, z));
    if (step % 9 === 0) for (const side of [-1, 1]) {
      const px = x + Math.cos(direction) * 1.9 * side;
      const pz = z - Math.sin(direction) * 1.9 * side;
      box(px, y + 0.32, pz, 0.24, 0.65, 0.24, stone);
      add(new THREE.SphereGeometry(0.18, 6, 4), stone, px, y + 0.7, pz);
    }
  }

  const pineOutline = new THREE.Shape();
  pineOutline.moveTo(-.13, 0);
  pineOutline.lineTo(-.13, 1.3);
  pineOutline.quadraticCurveTo(-.65, 1.12, -1.32, 1.60);
  pineOutline.lineTo(-.72, 2.35);
  pineOutline.quadraticCurveTo(-1.0, 2.22, -1.14, 2.57);
  pineOutline.lineTo(-.44, 3.11);
  pineOutline.lineTo(-.66, 3.09);
  pineOutline.quadraticCurveTo(-.37, 3.45, -.04, 4.15);
  pineOutline.quadraticCurveTo(.34, 3.54, .79, 3.17);
  pineOutline.lineTo(.48, 3.16);
  pineOutline.quadraticCurveTo(.82, 2.76, 1.22, 2.49);
  pineOutline.lineTo(.81, 2.35);
  pineOutline.quadraticCurveTo(1.18, 2.05, 1.34, 1.59);
  pineOutline.quadraticCurveTo(.65, 1.21, .12, 1.45);
  pineOutline.lineTo(.13, 0);
  pineOutline.closePath();
  const pineCard = cutPaperGeometry(pineOutline, .08);
  const pineInk = pineCard.getAttribute("color");
  const pineVertex = pineCard.getAttribute("position");
  for (let i = 0; i < pineInk.count; i++) {
    const height = pineVertex.getY(i);
    const tint = height < 1.32 ? [.66, .50, .35] : height < 2.35 ? [.79, .89, .78] : [.91, .98, .87];
    pineInk.setXYZ(i, pineInk.getX(i) * tint[0], pineInk.getY(i) * tint[1], pineInk.getZ(i) * tint[2]);
  }
  for (let index = 0; index < 36; index++) {
    const angle = index * 2.39996;
    const ringIndex = 2 + index % 4;
    const point = rings[ringIndex][Math.floor(index * 7.3) % segments];
    const x = point.x + Math.sin(angle) * 2;
    const z = point.z + Math.cos(angle) * 2;
    if (z > TEMPLE_BOUNDS.maxZ && Math.abs(x) < 28) continue;
    const y = terrainHeight(x, z);
    const scale = 0.75 + index % 4 * 0.15;
    for (let turn = 0; turn < 2; turn++) {
      const pine = add(pineCard, pineMaterials[(index + turn) % pineMaterials.length], x, y, z);
      pine.scale.set(scale, scale * (turn ? .92 : 1), scale);
      pine.rotation.y = angle / 5 + turn * Math.PI / 2;
    }
    if (index % 3 === 0) {
      const rock = add(new THREE.IcosahedronGeometry(2.8, 1), exposedRock, x + 3, y + 0.45, z - 1);
      rock.scale.set(1.4, 0.65, 0.9);
      rock.rotation.y = angle;
    }
  }

  // Planted ledges sit beyond the walking boundary and frame the temple above the valley.
  for (let index = 0; index < 28; index++) {
    const angle = index / 28 * Math.PI * 2;
    const point = rings[1][Math.floor(index / 28 * segments)];
    if (point.z > TEMPLE_BOUNDS.maxZ - 4 && Math.abs(point.x) < 30) continue;
    const x = point.x * .98, z = point.z * .98;
    const y = terrainHeight(x, z);
    const rock = add(new THREE.IcosahedronGeometry(1, 1), exposedRock, x, y + .12, z);
    rock.scale.set(1.25 + index % 3 * .3, .45, .9);
    rock.rotation.y = angle;
    for (let tuft = 0; tuft < 3; tuft++) {
      const crown = add(new THREE.IcosahedronGeometry(1, 1), index % 5 === 0 ? floweringLeaves : ledgeLeaves[tuft], x + Math.cos(angle + tuft) * .85, y + .48 + tuft * .16, z + Math.sin(angle + tuft) * .65);
      crown.scale.set(.8, .48, .65);
    }
  }

  // Volumetric cloud banks wrap the lower slopes, leaving the connected foothills visible.
  for (let band = 0; band < 2; band++) for (let puff = 0; puff < 30; puff++) {
    const angle = puff / 30 * Math.PI * 2 + band * 0.24;
    const width = band === 0 ? 105 : 174;
    const depth = band === 0 ? 83 : 137;
    const cloud = add(new THREE.SphereGeometry(1, 10, 5), cloudMaterials[band], Math.cos(angle) * width, (band === 0 ? -32 : -67) + Math.sin(angle * 4) * 2, Math.sin(angle) * depth);
    cloud.scale.set(13 + puff % 4 * 2, 2 + puff % 3 * 0.6, 8 + puff % 3 * 2);
    cloud.receiveShadow = false;
  }

  // Thin mountain silhouettes overlap in the distance like pages in a tunnel book.
  for (let layer = 0; layer < distantMaterials.length; layer++) {
    const geometry = paperRidgeGeometry(layer, .035);
    for (let peak = -2; peak <= 2; peak++) {
      const ridge = add(geometry, distantMaterials[layer], peak * 91 + layer * 19, -84 - layer * 2, -161 - layer * 58 - Math.abs(peak) * 11);
      ridge.rotation.y = -.05 + peak * .04;
      ridge.scale.set(72 + layer * 9, 115 + layer * 13 + Math.cos(peak * 3) * 13, 41);
      ridge.receiveShadow = false;
    }
  }

  group.updateMatrixWorld(true);
  const batches = new Map<string, { material: THREE.Material; shadow: boolean; pieces: THREE.BufferGeometry[] }>();
  for (const child of group.children) {
    if (!(child instanceof THREE.Mesh) || Array.isArray(child.material)) continue;
    const key = child.material.uuid + ':' + Object.keys(child.geometry.attributes).sort().join(',');
    const batch: { material: THREE.Material; shadow: boolean; pieces: THREE.BufferGeometry[] } = batches.get(key) ?? { material: child.material, shadow: child.receiveShadow, pieces: [] };
    const piece = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    batch.pieces.push(piece.applyMatrix4(child.matrixWorld));
    batches.set(key, batch);
  }
  group.clear();
  for (const batch of batches.values()) {
    const geometry = mergeGeometries(batch.pieces, false);
    batch.pieces.forEach(piece => piece.dispose());
    if (!geometry) continue;
    const mesh = add(geometry, batch.material);
    mesh.receiveShadow = batch.shadow;
  }
  group.userData = {
    summit: 0, mountainside: -23, foothills: -55, valley: -88,
    summitCoverage: { minX: -summitWidth + 2, maxX: summitWidth - 2, minZ: -summitDepth + 2, maxZ: summitDepth - 2 },
    staircaseSteps: stairPoints.length,
  };
  let disposed = false;
  return {
    group,
    dispose() {
      if (disposed) return;
      disposed = true;
      group.removeFromParent();
      group.clear();
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      geometries.clear();
      materials.clear();
    },
  };
}
