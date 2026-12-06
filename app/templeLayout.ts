/** Plateau walls sit half a unit outside the walking limits. */
export const TEMPLE_BOUNDS = { minX: -71.5, maxX: 71.5, minZ: -55.5, maxZ: 55.5 } as const;

/** Building centers shared by the scenery, paths, rituals and residents. +Z faces the mountain gate. */
export const TEMPLE_LAYOUT = {
  library: { x: 0, z: -43, width: 20, depth: 10 },
  cloudHall: { x: 34, z: -39, width: 20, depth: 18 },
  guanyin: { x: -38, z: -27 },
  wenshu: { x: 58, z: -14 },
  caishen: { x: 56, z: 21 },
  drumTower: { x: -60, z: -43 },
  bellTower: { x: 61, z: -43 },
  bellPavilion: { x: 28, z: -10 },
  meditation: { x: -46, z: 2 },
  lampTower: { x: 42, z: 41 },
} as const;
