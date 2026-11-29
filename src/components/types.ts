export interface Toast {
  id: number;
  text: string;
  tone: "gold" | "plain" | "jade";
}

export interface RunResult {
  mode: import("@/lib/game/engine").Mode;
  reason: "topple" | "time";
  score: number;
  height: number;
  perfects: number;
  bestCombo: number;
  newBest: boolean;
  unlocked: string[];
  dateKey: string;
}
