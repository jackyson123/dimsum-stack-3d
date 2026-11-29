/**
 * Local persistence: high scores per mode, today's daily best, the dim sum
 * codex and the mute switch. Guarded so it is harmless during SSR or when the
 * browser refuses storage (private mode, quota, embedded webviews).
 */

import type { DimSumId } from "./constants";
import type { Mode } from "./engine";

export interface SaveData {
  version: 1;
  best: Record<Mode, number>;
  daily: Record<string, number>;
  unlocked: DimSumId[];
  muted: boolean;
  plays: number;
  totalPerfects: number;
  lastMode: Mode;
}

const KEY = "dimsum-stack-3d:save:v1";
const DAILY_KEEP = 21;

export function emptySave(): SaveData {
  return {
    version: 1,
    best: { endless: 0, speed: 0, daily: 0 },
    daily: {},
    unlocked: [],
    muted: false,
    plays: 0,
    totalPerfects: 0,
    lastMode: "endless",
  };
}

function storage(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    const probe = "__dimsum_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadSave(): SaveData {
  const store = storage();
  if (!store) return emptySave();
  try {
    const raw = store.getItem(KEY);
    if (!raw) return emptySave();
    const parsed = JSON.parse(raw) as Partial<SaveData> | null;
    if (!parsed || typeof parsed !== "object") return emptySave();
    const base = emptySave();
    return {
      ...base,
      ...parsed,
      version: 1,
      best: { ...base.best, ...(parsed.best ?? {}) },
      daily: { ...(parsed.daily ?? {}) },
      unlocked: Array.isArray(parsed.unlocked) ? parsed.unlocked : [],
    };
  } catch {
    return emptySave();
  }
}

export function writeSave(data: SaveData): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full or blocked — the run simply stays in memory */
  }
}

export interface RunRecord {
  mode: Mode;
  score: number;
  height: number;
  perfects: number;
  dateKey: string;
}

export interface RecordOutcome {
  save: SaveData;
  newBest: boolean;
  unlocked: DimSumId[];
}

/** Merge a finished run into the save file and report what is new. */
export function recordRun(previous: SaveData, run: RunRecord, gained: DimSumId[]): RecordOutcome {
  const save: SaveData = {
    ...previous,
    best: { ...previous.best },
    daily: { ...previous.daily },
    unlocked: [...previous.unlocked],
    plays: previous.plays + 1,
    totalPerfects: previous.totalPerfects + run.perfects,
    lastMode: run.mode,
  };

  const previousBest = previous.best[run.mode] ?? 0;
  const newBest = run.score > previousBest;
  if (newBest) save.best[run.mode] = run.score;

  if (run.mode === "daily") {
    const dayBest = previous.daily[run.dateKey] ?? 0;
    if (run.score > dayBest) save.daily[run.dateKey] = run.score;
    const keys = Object.keys(save.daily).sort();
    for (const key of keys.slice(0, Math.max(0, keys.length - DAILY_KEEP))) {
      delete save.daily[key];
    }
  }

  const unlocked: DimSumId[] = [];
  for (const id of gained) {
    if (!save.unlocked.includes(id)) {
      save.unlocked.push(id);
      unlocked.push(id);
    }
  }

  writeSave(save);
  return { save, newBest, unlocked };
}

export function setMuted(previous: SaveData, muted: boolean): SaveData {
  const save = { ...previous, muted };
  writeSave(save);
  return save;
}
