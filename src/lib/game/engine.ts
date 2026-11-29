/**
 * The whole game rulebook, with no Three.js and no DOM in sight.
 * `StackRun` is a small state machine: aim → fall → settle → aim …
 * The scene renders whatever this says, and the Vitest suite pins it down.
 */

import { DIM_SUM, type DimSumId, TUNING } from "./constants";
import { dailySeed, mulberry32, shuffle, triangleWave } from "./rng";

export type Mode = "endless" | "speed" | "daily";
export type Phase = "aiming" | "falling" | "settling" | "collapsing" | "over";
export type PlacementKind = "perfect" | "good" | "miss";
export type OverReason = "topple" | "time";

export interface Footprint {
  x: number;
  z: number;
  r: number;
}

export interface PlacementResult {
  kind: PlacementKind;
  offset: number;
  radius: number;
  centerShift: number;
  points: number;
  combo: number;
  stabilised: boolean;
}

export interface PlacementArgs {
  offset: number;
  radius: number;
  tolerance: number;
  combo: number;
  perfects: number;
  baseRadius?: number;
}

/**
 * Classify one drop and work out the next radius, combo and points.
 * Pure: same arguments always give the same answer.
 */
export function evaluatePlacement(args: PlacementArgs): PlacementResult {
  const { offset, radius, tolerance, combo, perfects } = args;
  const baseRadius = args.baseRadius ?? TUNING.baseRadius;
  const distance = Math.abs(offset);

  // Nothing overlaps: the steamer slips off the stack.
  if (distance >= radius) {
    return {
      kind: "miss",
      offset,
      radius,
      centerShift: 0,
      points: 0,
      combo: 0,
      stabilised: false,
    };
  }

  // Dead centre (within the window): the steamer is nudged to the middle.
  if (distance <= tolerance) {
    const nextCombo = combo + 1;
    const points =
      TUNING.scorePerfect + TUNING.comboBonus * Math.min(nextCombo - 1, TUNING.comboCap);
    const nextPerfects = perfects + 1;
    const stabilised = nextPerfects % TUNING.stabiliseEvery === 0;
    const grown = stabilised
      ? Math.min(baseRadius, radius + TUNING.stabiliseGrow)
      : radius;
    return {
      kind: "perfect",
      offset,
      radius: grown,
      centerShift: 0,
      points,
      combo: nextCombo,
      stabilised,
    };
  }

  // Partial overhang: the rim is trimmed and the basket centres itself a
  // little, exactly like slicing the overhanging bamboo with a knife.
  const trimmed = radius - distance / 2;
  if (trimmed < TUNING.minRadius) {
    return {
      kind: "miss",
      offset,
      radius,
      centerShift: 0,
      points: 0,
      combo: 0,
      stabilised: false,
    };
  }

  return {
    kind: "good",
    offset,
    radius: trimmed,
    centerShift: offset / 2,
    points: TUNING.scoreGood,
    combo: 0,
    stabilised: false,
  };
}

export function toleranceFor(radius: number): number {
  return Math.max(TUNING.minTolerance, radius * TUNING.toleranceRatio);
}

export type RunEvent =
  | {
      type: "place";
      kind: PlacementKind;
      points: number;
      dimSum: DimSumId;
      combo: number;
      stabilised: boolean;
    }
  | { type: "unlock"; id: DimSumId }
  | { type: "milestone"; height: number; bonus: number }
  | { type: "topple" }
  | {
      type: "over";
      reason: OverReason;
      score: number;
      height: number;
      perfects: number;
      bestCombo: number;
    };

export interface RunSnapshot {
  mode: Mode;
  phase: Phase;
  score: number;
  height: number;
  combo: number;
  bestCombo: number;
  perfects: number;
  goods: number;
  timeLeft: number;
  activeX: number;
  activeDimSum: DimSumId | null;
  activeSpeed: number;
  lastResult: PlacementResult | null;
  topRadius: number;
  topX: number;
  towerTopY: number;
  shake: number;
}

const PHASE_TIME = {
  falling: TUNING.fallDuration,
  settling: TUNING.settleDuration,
  collapsing: TUNING.collapseDuration,
} as const;

const PRECOMPUTED_LAYERS = 128;

export class StackRun {
  readonly mode: Mode;
  readonly seed: number;

  phase: Phase = "aiming";
  score = 0;
  height = 0;
  combo = 0;
  bestCombo = 0;
  perfects = 0;
  goods = 0;
  timeLeft: number;
  tower: Footprint[] = [{ x: 0, z: 0, r: TUNING.baseRadius }];
  lastResult: PlacementResult | null = null;

  private readonly sequence: DimSumId[];
  private readonly startPhases: number[];
  private readonly jitters: number[];

  private activeDimSum: DimSumId;
  private activeStartPhase = 0;
  private aimElapsed = 0;
  private phaseTime = 0;
  private pending: { offset: number; dimSum: DimSumId; x: number } | null = null;
  private expiryQueued = false;
  private events: RunEvent[] = [];
  private prevX = 0;

  constructor(mode: Mode, seed?: number) {
    this.mode = mode;
    this.seed = seed ?? Math.floor(Math.random() * 0xffffffff);
    this.timeLeft = mode === "speed" ? TUNING.speedModeDuration : -1;

    const orderRand = mulberry32(this.seed);
    const ordered = shuffle(
      DIM_SUM.map((item) => item.id),
      orderRand,
    );
    this.sequence = ordered;

    const layoutRand = mulberry32(this.seed ^ 0x9e3779b9);
    this.startPhases = Array.from({ length: PRECOMPUTED_LAYERS }, () => layoutRand());
    // The very first basket always starts dead centre so a newcomer's first
    // tap has a fair chance of landing perfectly.
    this.startPhases[0] = 0.5;
    this.jitters = Array.from({ length: PRECOMPUTED_LAYERS }, () => layoutRand() * 2 - 1);

    this.activeDimSum = this.sequence[0];
    this.activeStartPhase = this.startPhases[0];
  }

  static daily(dateKey: string): StackRun {
    return new StackRun("daily", dailySeed(dateKey));
  }

  get top(): Footprint {
    return this.tower[this.tower.length - 1];
  }

  get towerTopY(): number {
    return this.height * TUNING.steamerHeight;
  }

  /** Radius of the basket currently waiting to be dropped on. */
  get topRadius(): number {
    return this.top.r;
  }

  /** How far the basket sweeps either side of the stack, in world units. */
  get swing(): number {
    return Math.max(0.55, Math.min(TUNING.swing, this.top.r * 1.32));
  }

  get speed(): number {
    const base = this.mode === "speed" ? TUNING.speedModeStart : TUNING.startSpeed;
    return Math.min(TUNING.maxSpeed, base + this.height * TUNING.speedPerHeight);
  }

  /** Current x of the moving steamer, derived from aim time (frame independent). */
  get activeX(): number {
    if (this.phase === "over") return this.prevX;
    if (this.phase === "falling" && this.pending) return this.pending.x;
    if (this.phase === "collapsing" && this.pending) return this.pending.x;
    const swing = this.swing;
    const turns = this.activeStartPhase + (this.aimElapsed * this.speed) / (2 * swing);
    return swing * triangleWave(turns);
  }

  /** 0 → 1 progress of the steamer's flight down onto the stack. */
  get fallProgress(): number {
    if (this.phase !== "falling") return this.phase === "settling" || this.phase === "collapsing" ? 1 : 0;
    return Math.min(1, this.phaseTime / PHASE_TIME.falling);
  }

  get collapseProgress(): number {
    if (this.phase !== "collapsing") return 0;
    return Math.min(1, this.phaseTime / PHASE_TIME.collapsing);
  }

  snapshot(): RunSnapshot {
    return {
      mode: this.mode,
      phase: this.phase,
      score: this.score,
      height: this.height,
      combo: this.combo,
      bestCombo: this.bestCombo,
      perfects: this.perfects,
      goods: this.goods,
      timeLeft: this.timeLeft,
      activeX: this.activeX,
      activeDimSum: this.phase === "over" ? null : this.activeDimSum,
      activeSpeed: this.speed,
      lastResult: this.lastResult,
      topRadius: this.top.r,
      topX: this.top.x,
      towerTopY: this.towerTopY,
      shake: this.phase === "collapsing" ? 1 - this.collapseProgress : 0,
    };
  }

  /** Drop the moving steamer. Returns false when a drop is not allowed yet. */
  drop(): boolean {
    if (this.phase !== "aiming") return false;
    if (this.mode === "speed" && this.timeLeft <= 0) return false;
    const x = this.activeX;
    this.pending = { offset: x - this.top.x, dimSum: this.activeDimSum, x };
    this.prevX = x;
    this.phase = "falling";
    this.phaseTime = 0;
    return true;
  }

  update(dt: number): void {
    if (this.phase === "over") return;
    const step = Math.max(0, Math.min(dt, 0.25));
    if (step === 0) return;

    if (this.mode === "speed") {
      this.timeLeft = Math.max(0, this.timeLeft - step);
      if (this.timeLeft === 0) {
        if (this.phase === "aiming") {
          this.finish("time");
          return;
        }
        this.expiryQueued = true;
      }
    }

    if (this.phase === "aiming") {
      this.aimElapsed += step;
      return;
    }

    this.phaseTime += step;

    if (this.phase === "falling" && this.phaseTime >= PHASE_TIME.falling) {
      this.resolve();
      return;
    }

    if (this.phase === "settling" && this.phaseTime >= PHASE_TIME.settling) {
      if (this.expiryQueued) {
        this.finish("time");
        return;
      }
      this.spawnNext();
      return;
    }

    if (this.phase === "collapsing" && this.phaseTime >= PHASE_TIME.collapsing) {
      this.finish("topple");
    }
  }

  drainEvents(): RunEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  private spawnNext(): void {
    const layer = this.height;
    this.phase = "aiming";
    this.phaseTime = 0;
    this.aimElapsed = 0;
    this.activeDimSum = this.sequence[layer % this.sequence.length];
    this.activeStartPhase = this.startPhases[layer % this.startPhases.length];
    this.lastResult = null;
  }

  private resolve(): void {
    const pending = this.pending;
    if (!pending) {
      this.spawnNext();
      return;
    }
    const top = this.top;
    const tolerance = toleranceFor(top.r);
    const result = evaluatePlacement({
      offset: pending.offset,
      radius: top.r,
      tolerance,
      combo: this.combo,
      perfects: this.perfects,
    });
    this.lastResult = result;

    this.events.push({
      type: "place",
      kind: result.kind,
      points: result.points,
      dimSum: pending.dimSum,
      combo: result.combo,
      stabilised: result.stabilised,
    });

    if (result.kind === "miss") {
      this.combo = 0;
      this.phase = "collapsing";
      this.phaseTime = 0;
      this.events.push({ type: "topple" });
      return;
    }

    const jitter = this.jitters[this.height % this.jitters.length] * 0.05;
    this.tower.push({
      x: top.x + result.centerShift,
      z: this.tower.length === 1 ? 0 : jitter,
      r: result.radius,
    });

    this.height += 1;
    this.score += result.points;
    this.combo = result.combo;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    if (result.kind === "perfect") {
      this.perfects += 1;
    } else {
      this.goods += 1;
    }

    this.events.push({ type: "unlock", id: pending.dimSum });

    if (this.height % TUNING.milestoneEvery === 0) {
      this.score += TUNING.milestoneBonus;
      this.events.push({
        type: "milestone",
        height: this.height,
        bonus: TUNING.milestoneBonus,
      });
    }

    this.phase = "settling";
    this.phaseTime = 0;
  }

  private finish(reason: OverReason): void {
    this.phase = "over";
    this.phaseTime = 0;
    this.events.push({
      type: "over",
      reason,
      score: this.score,
      height: this.height,
      perfects: this.perfects,
      bestCombo: this.bestCombo,
    });
  }
}
