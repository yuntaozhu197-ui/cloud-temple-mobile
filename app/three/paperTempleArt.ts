import * as THREE from "three";
import { cutPaperGeometry, finishPaper, makePaperPrint, paperRandom } from "./paperStock";

/** Folded lotus petals, painted timber and drifting scraps for the mountain temple. */
export function createPaperTempleArt(grain: THREE.Texture) {
  const materials: THREE.Material[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const keep = <T extends THREE.BufferGeometry>(geometry: T) => {
    geometries.push(geometry);
    const points = geometry.getAttribute("position");
    if (points && !geometry.hasAttribute("color")) {
      geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(points.count * 3).fill(1), 3));
    }
    return geometry;
  };
  function stock(color: string, map: THREE.Texture = grain) {
    const surface = finishPaper(new THREE.MeshStandardMaterial({ color, vertexColors: true, map }));
    materials.push(surface);
    return surface;
  }

  const petal = new THREE.Shape();
  petal.moveTo(0, 0);
  petal.quadraticCurveTo(-.28, .18, -.30, .39);
  petal.quadraticCurveTo(-.34, .65, 0, 1);
  petal.quadraticCurveTo(.36, .69, .28, .36);
  petal.quadraticCurveTo(.19, .13, 0, 0);
  // Split the surface along its crease so the two sides catch light independently.
  const petalFace = new THREE.Shape();
  petalFace.moveTo(0, 0);
  petalFace.quadraticCurveTo(-.28, .18, -.30, .39);
  petalFace.quadraticCurveTo(-.34, .65, 0, 1);
  petalFace.lineTo(0, 0);
  const petalGeometry = keep(cutPaperGeometry(petalFace, .029));
  const points = petalGeometry.getAttribute("position");
  const colors = petalGeometry.getAttribute("color");
  const uv = petalGeometry.getAttribute("uv");
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i);
    points.setZ(i, points.getZ(i) + y * y * .19 + points.getX(i) * .47);
    uv.setX(i, uv.getX(i) * .5);
    const light = colors.getX(i) * (.82 + .18 * y);
    colors.setXYZ(i, light, light * (.84 + .16 * y), light * (.83 + .17 * y));
  }
  petalGeometry.computeVertexNormals();
  const otherHalf = keep(petalGeometry.clone().rotateY(Math.PI));
  // The reflected half has the same paper curl, with its own reflected normals and triangle winding.
  const otherPoints = otherHalf.getAttribute("position");
  const otherNormals = otherHalf.getAttribute("normal");
  const otherUv = otherHalf.getAttribute("uv");
  for (let i = 0; i < otherPoints.count; i++) {
    otherPoints.setZ(i, -otherPoints.getZ(i));
    otherNormals.setZ(i, -otherNormals.getZ(i));
    otherUv.setX(i, 1 - otherUv.getX(i));
  }
  for (const attribute of [otherPoints, otherNormals, otherUv, otherHalf.getAttribute("color")]) {
    for (let i = 0; i < attribute.count; i += 3) {
      for (let axis = 0; axis < attribute.itemSize; axis++) {
        const first = (i + 1) * attribute.itemSize + axis;
        const second = (i + 2) * attribute.itemSize + axis;
        const value = attribute.array[first];
        attribute.array[first] = attribute.array[second];
        attribute.array[second] = value;
      }
    }
  }
  // Collapse each pair into one mesh so the full blossom can join the static scenery batches.
  const foldedPetal = keep(new THREE.BufferGeometry());
  for (const key of ["position", "normal", "uv", "color"]) {
    const a = petalGeometry.getAttribute(key), b = otherHalf.getAttribute(key);
    const data = new Float32Array(a.array.length + b.array.length);
    data.set(a.array);
    data.set(b.array, a.array.length);
    foldedPetal.setAttribute(key, new THREE.BufferAttribute(data, a.itemSize));
  }

  const harmonies = [
    ["#ba5c56", "#e9a68b", "#f6d6af"],
    ["#ac7068", "#d3988e", "#f4dcc7"],
    ["#ac7c4f", "#dabb75", "#f7e3b0"],
  ].map(colors => colors.map(color => stock(color)));
  const stalk = keep(new THREE.CylinderGeometry(.022, .034, 1, 5));
  const center = keep(new THREE.CylinderGeometry(.10, .063, .09, 7));
  const stem = stock("#55785f");
  const leafDark = stock("#577764");
  const leafLight = stock("#86a072");
  const seed = stock("#d5a55c");
  const tassel = stock("#b55a49");
  const cord = stock("#efd298");
  const jade = stock("#294f47");
  const edge = stock("#a87949");
  const trim = stock("#d8b477");

  function part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, surface: THREE.Material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function bloom(x: number, y: number, z: number, size: number, height: number, variant: number) {
    const group = new THREE.Group();
    group.name = "折纸莲花";
    group.position.set(x, y, z);
    const inks = harmonies[variant % harmonies.length];
    const random = paperRandom(793 + variant * 83);
    part(group, stalk, stem, 0, height * .5, 0).scale.set(size, height, size);
    const leaf = part(group, foldedPetal, variant % 2 === 0 ? leafDark : leafLight, 0, height * .42, 0);
    leaf.rotateY(random() * Math.PI * 2);
    leaf.rotateX(Math.PI * .38);
    leaf.scale.set(size * .55, size * .72, size * .35);
    const rows = [
      { count: 7, radius: .09, scale: 1, pitch: .98 },
      { count: 5, radius: .055, scale: .71, pitch: .66 },
      { count: 3, radius: .026, scale: .50, pitch: .43 },
    ];
    for (const [row, ring] of rows.entries()) for (let i = 0; i < ring.count; i++) {
      const angle = (i / ring.count + row * .11) * Math.PI * 2 + variant * 1.78;
      const blade = part(group, foldedPetal, inks[row], Math.sin(angle) * ring.radius * size, height + row * .022 * size, Math.cos(angle) * ring.radius * size);
      blade.rotateY(angle);
      blade.rotateX(ring.pitch + (random() - .5) * .15);
      blade.scale.setScalar((.90 + random() * .18) * size * ring.scale);
    }
    part(group, center, seed, 0, height + size * .23, 0).scale.setScalar(size);
    return group;
  }

  const paintedTimber = makePaperPrint(512, ctx => {
    // The edge of each repeated bay is a continuation of the same printed border.
    ctx.fillStyle = "#2e544e";
    ctx.fillRect(0, 0, 512, 512);
    for (const y of [32, 440]) {
      ctx.fillStyle = "#825341";
      ctx.fillRect(0, y, 512, 40);
      ctx.fillStyle = "#d0a363";
      ctx.fillRect(0, y + 8, 512, 12);
    }
    function cloud(x: number, y: number, direction: number) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(direction, 1);
      const shape = new Path2D("M0 0Q44-18 59-56Q75-88 106-67Q141-86 157-44Q209-43 184 7Q120 28 0 0Z");
      ctx.fillStyle = "#c9a672";
      ctx.fill(shape);
      ctx.translate(0, -7);
      ctx.scale(.94, .85);
      ctx.fillStyle = "#567b68";
      ctx.fill(shape);
      ctx.restore();
    }
    cloud(36, 278, 1);
    cloud(476, 278, -1);
    ctx.translate(256, 264);
    for (const [radius, color] of [[79, "#8e4b3e"], [69, "#e0b477"], [61, "#36635a"]] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.2, radius, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#f3d79a";
    ctx.fill(new Path2D("M0 -42Q-29-20-10 12Q-37-9-54 0Q-31 37 0 33Q31 37 54 0Q37-9 10 12Q29-20 0-42Z"));
  });
  const painted = stock(paintedTimber ? "#fff1d7" : "#5c7b6b", paintedTimber);
  const plaqueBox = keep(new THREE.BoxGeometry(1, 1, 1));
  // The actual lip of the frieze is thicker than the printed border within it.
  function frieze(x: number, y: number, z: number, width: number, height: number) {
    const panel = new THREE.Group();
    panel.name = "莲纹彩绘檐枋";
    panel.position.set(x, y, z);
    part(panel, plaqueBox, edge).scale.set(width, height, .16);
    part(panel, plaqueBox, painted, 0, 0, .095).scale.set(width - .09, height - .075, .065);
    for (const side of [-1, 1]) {
      part(panel, plaqueBox, trim, 0, side * (height / 2 - .022), .133).scale.set(width - .085, .025, .025);
    }
    return panel;
  }

  const bannerOutline = new THREE.Shape();
  bannerOutline.moveTo(-.5, 0);
  bannerOutline.lineTo(-.50, -.77);
  bannerOutline.lineTo(-.17, -1);
  bannerOutline.lineTo(0, -.92);
  bannerOutline.lineTo(.17, -1);
  bannerOutline.lineTo(.50, -.77);
  bannerOutline.lineTo(.5, 0);
  bannerOutline.closePath();
  const bannerGeometry = keep(cutPaperGeometry(bannerOutline, .034));
  const bannerInk = makePaperPrint(256, ctx => {
    ctx.fillStyle = "#9d5044";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#e4ba7c";
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 10, 228, 228);
    ctx.translate(128, 122);
    ctx.fillStyle = "#efd79c";
    ctx.fill(new Path2D("M0-52Q-38-22-15 17Q-41-15-68-2Q-39 43 0 43Q39 43 68-2Q41-15 15 17Q38-22 0-52Z"));
    ctx.fillRect(-32, 54, 64, 3);
  });
  const bannerSurface = stock(bannerInk ? "#fff2d5" : "#ae5b4b", bannerInk);
  function banner(x: number, y: number, z: number, width: number, height: number) {
    const rig = new THREE.Group();
    rig.name = "莲纹纸幡";
    rig.position.set(x, y, z);
    part(rig, plaqueBox, jade).scale.set(width * 1.18, .075, .10);
    part(rig, bannerGeometry, bannerSurface, 0, -.045, .05).scale.set(width, height, 1);
    for (const side of [-1, 1]) {
      part(rig, plaqueBox, cord, side * width * .56, 0, 0).scale.set(.075, .085, .105);
      part(rig, plaqueBox, tassel, side * width * .45, -height * .89, .07).scale.set(.055, height * .18, .025);
    }
    return rig;
  }

  const driftGeometry = keep(cutPaperGeometry(petal, .042));
  const petals = new THREE.InstancedMesh(driftGeometry, harmonies[0][1], 12);
  petals.name = "庭院微风中的纸瓣";
  petals.frustumCulled = false;
  petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const drift = paperRandom(18742);
  const flights = Array.from({ length: petals.count }, () => ({
    side: drift() < .5 ? -1 : 1, period: 12 + drift() * 9, phase: drift(),
    x: 3 + drift() * 3.1, z: 5.6 + drift() * 10.2, size: .082 + drift() * .06,
  }));
  const transform = new THREE.Object3D();
  function animate(time: number) {
    for (const [i, flight] of flights.entries()) {
      const t = (time / flight.period + flight.phase) % 1;
      transform.position.set(flight.side * (flight.x - t * 1.45) + Math.sin(t * 4.6 + i) * .35,
        3.7 * (1 - t) + .041, flight.z - t * 3.4 + Math.sin(i + t * 5) * .2);
      transform.rotation.set(t * 7 + i, t * 6 - i, Math.sin(t * 11 + i) * .87);
      transform.scale.setScalar(flight.size * THREE.MathUtils.smoothstep(t, 0, .13) * (1 - THREE.MathUtils.smoothstep(t, .86, 1)));
      transform.updateMatrix();
      petals.setMatrixAt(i, transform.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
  }
  animate(0);
  return {
    bloom, frieze, banner, petals, animate,
    dispose() {
      petals.dispose();
      paintedTimber?.dispose();
      bannerInk?.dispose();
      materials.forEach(surface => surface.dispose());
      geometries.forEach(geometry => geometry.dispose());
    },
  };
}
