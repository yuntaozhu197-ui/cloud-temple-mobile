import { TEMPLE_LAYOUT } from "../templeLayout";

export const RUBBING_IDS = ["bell", "pagoda", "library"] as const;
export type RubbingId = typeof RUBBING_IDS[number];

type RubbingLocation = { id: RubbingId; name: string; title: string; description: string; x: number; z: number };

export const RUBBING_LOCATIONS: Record<RubbingId, RubbingLocation> = {
  bell: {
    id: "bell", name: "钟楼", title: "铜钟云纹", x: TEMPLE_LAYOUT.bellTower.x + 3.7, z: TEMPLE_LAYOUT.bellTower.z + 7.5,
    description: "铜钟沿着一圈卷云。隔着宣纸按下去，云纹就会从墨色中显出来。",
  },
  pagoda: {
    id: "pagoda", name: "少林塔林", title: "塔林石刻", x: -39.2, z: 25.5,
    description: "风吹过塔林，旧石上还留着五层石塔的轮廓和细密的砖纹。",
  },
  library: {
    id: "library", name: "藏经阁", title: "檐下瓦当", x: TEMPLE_LAYOUT.library.x - 12.9, z: TEMPLE_LAYOUT.library.z + 2.4,
    description: "藏经阁的一枚旧瓦当，边缘有风吹雨打留下的痕迹。",
  },
};

export type RubbingAlbum = {
  introduced: boolean;
  prints: Partial<Record<RubbingId, string>>;
};

export function rubbingStorageKey(playerId: string) {
  return `cloud-temple-rubbings:v1:${playerId}`;
}

export function readRubbingAlbum(playerId: string): RubbingAlbum {
  const album: RubbingAlbum = { introduced: false, prints: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(rubbingStorageKey(playerId)) ?? "null");
    album.introduced = saved?.introduced === true;
    for (const id of RUBBING_IDS) {
      const stamp = saved?.prints?.[id];
      if (typeof stamp === "string" && /^\d{4}-\d{2}-\d{2}$/.test(stamp)) album.prints[id] = stamp;
    }
  } catch { /* A missing or damaged album starts empty. */ }
  return album;
}

export function saveRubbingAlbum(playerId: string, album: RubbingAlbum) {
  try { localStorage.setItem(rubbingStorageKey(playerId), JSON.stringify(album)); }
  catch { /* The album remains available for this visit. */ }
}

export function rubbingDay(now = Date.now()) {
  return new Date(now + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
