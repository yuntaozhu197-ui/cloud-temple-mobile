export const DUTY_IDS = ["sweep", "water", "feed"] as const;
export type DutyId = typeof DUTY_IDS[number];

export const TEMPLE_DUTIES = {
  sweep: { title: "扫落叶", place: "山门石阶", x: 0, z: 21.5, instruction: "把石阶上的落叶轻轻扫走。" },
  water: { title: "给花浇水", place: "花园", x: 16, z: 6.4, instruction: "给花圃里的四株花浇浇水。" },
  feed: { title: "喂锦鲤", place: "莲池", x: 5.45, z: 2, instruction: "在池边撒三次鱼食，等锦鲤游过来。" },
} satisfies Record<DutyId, { title: string; place: string; x: number; z: number; instruction: string }>;

export function todayDuty(now = Date.now()) {
  const day = Math.floor((now + 8 * 60 * 60 * 1000) / 86_400_000);
  return { day, id: DUTY_IDS[day % DUTY_IDS.length] };
}
