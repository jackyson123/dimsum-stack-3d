/**
 * Shared tuning constants and the dim sum catalogue.
 * Everything the game plays with lives here so the pure engine and the
 * Three.js scene can never drift apart.
 */

export type DimSumId =
  | "har-gow"
  | "siu-mai"
  | "char-siu-bao"
  | "custard-bun"
  | "egg-tart"
  | "ma-lai-go"
  | "phoenix-claws"
  | "cheung-fun"
  | "spring-roll"
  | "xiao-long-bao";

export type Rarity = "common" | "special" | "rare";

export interface DimSum {
  id: DimSumId;
  name: string;
  en: string;
  note: string;
  rarity: Rarity;
  /** Warm accent colour used by the codex card and the perfect burst. */
  accent: string;
}

export const DIM_SUM: readonly DimSum[] = [
  {
    id: "har-gow",
    name: "蝦餃",
    en: "Har Gow",
    note: "十三摺水晶皮，透出橙紅蝦肉。疊籠嘅第一課。",
    rarity: "special",
    accent: "#ff9d7a",
  },
  {
    id: "siu-mai",
    name: "燒賣",
    en: "Siu Mai",
    note: "黃皮豬肉蝦，頂上一粒蟹籽。茶樓最忠實嘅夥伴。",
    rarity: "common",
    accent: "#f4c452",
  },
  {
    id: "char-siu-bao",
    name: "叉燒包",
    en: "Char Siu Bao",
    note: "爆口露出蜜汁叉燒，白軟包身微微開口笑。",
    rarity: "common",
    accent: "#e0734b",
  },
  {
    id: "custard-bun",
    name: "流沙包",
    en: "Custard Bun",
    note: "一咬鹹蛋黃流心，小心燙嘴。金黃色嘅誘惑。",
    rarity: "special",
    accent: "#ffcc55",
  },
  {
    id: "egg-tart",
    name: "蛋撻",
    en: "Egg Tart",
    note: "曲奇皮托住震騰騰蛋漿，出爐五分鐘內最好。",
    rarity: "common",
    accent: "#ffb545",
  },
  {
    id: "ma-lai-go",
    name: "馬拉糕",
    en: "Ma Lai Go",
    note: "黑糖蒸糕，蜂巢氣孔，鬆軟帶焦糖香。",
    rarity: "common",
    accent: "#b57a3c",
  },
  {
    id: "phoenix-claws",
    name: "鳳爪",
    en: "Phoenix Claws",
    note: "豉汁炆到起膠，識食一定先吮骨。",
    rarity: "special",
    accent: "#a45234",
  },
  {
    id: "cheung-fun",
    name: "腸粉",
    en: "Cheung Fun",
    note: "薄如綢緞嘅米漿捲，淋上甜豉油同蔥花。",
    rarity: "common",
    accent: "#f0e6d2",
  },
  {
    id: "spring-roll",
    name: "春卷",
    en: "Spring Roll",
    note: "金黃脆皮包住冬菇肉絲，一啖咔嚓聲。",
    rarity: "common",
    accent: "#d99a3f",
  },
  {
    id: "xiao-long-bao",
    name: "小籠包",
    en: "Xiao Long Bao",
    note: "十八摺，一包湯。先開窗、後飲湯、再食包。",
    rarity: "rare",
    accent: "#f6e9d4",
  },
] as const;

export const DIM_SUM_BY_ID: Record<DimSumId, DimSum> = DIM_SUM.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<DimSumId, DimSum>,
);

export const RARITY_LABEL: Record<Rarity, string> = {
  common: "常客",
  special: "招牌",
  rare: "稀有",
};

export const TUNING = {
  /** Radius of the very first bamboo steamer, in world units. */
  baseRadius: 1.5,
  /** Height of one steamer, in world units. */
  steamerHeight: 0.44,
  /** A steamer may never shrink below this or the tower topples. */
  minRadius: 0.34,
  /** Perfect window = max(minTolerance, radius * toleranceRatio). */
  toleranceRatio: 0.1,
  minTolerance: 0.075,
  /** Radius recovered every stabiliseEvery perfects in a row. */
  stabiliseEvery: 3,
  stabiliseGrow: 0.06,
  scorePerfect: 10,
  scoreGood: 5,
  comboBonus: 5,
  comboCap: 9,
  milestoneEvery: 10,
  milestoneBonus: 50,
  /** Horizontal sweep of the moving steamer, in world units. */
  swing: 3.15,
  startSpeed: 1.55,
  speedPerHeight: 0.075,
  maxSpeed: 6.2,
  speedModeStart: 2.5,
  speedModeDuration: 60,
  /** Seconds the steamer takes to fall from the gantry to the stack. */
  fallDuration: 0.3,
  /** Seconds the stack settles before the next steamer appears. */
  settleDuration: 0.24,
  /** Seconds the collapse animation runs before the result screen. */
  collapseDuration: 1.5,
  /** Aims that land within this many units of the perfect centre are snapped. */
  perfectSnap: 0.16,
} as const;

export const MODE_LABEL = {
  endless: { name: "無盡疊高", en: "Endless Tower", blurb: "一籠一籠疊上去，越高越快" },
  speed: { name: "60 秒極速", en: "60s Speed Stack", blurb: "一分鐘內疊到最多層" },
  daily: { name: "每日同款", en: "Daily Challenge", blurb: "全港同一個點心序列" },
} as const;
