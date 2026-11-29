import { describe, expect, it } from "vitest";
import { DIM_SUM, TUNING } from "@/lib/game/constants";
import {
  StackRun,
  evaluatePlacement,
  toleranceFor,
  type RunEvent,
  type RunSnapshot,
} from "@/lib/game/engine";
import { dailySeed, hkDateKey, mulberry32, triangleWave } from "@/lib/game/rng";
import { emptySave, recordRun } from "@/lib/game/storage";

const STEP = 1 / 60;

function advance(run: StackRun, seconds: number, step = STEP): void {
  const steps = Math.round(seconds / step);
  for (let i = 0; i < steps; i += 1) run.update(step);
}

/** Wait until the moving steamer is close to the middle, then drop it. */
function dropNearCentre(run: StackRun, tolerance = 0.05): boolean {
  for (let i = 0; i < 60 * 240; i += 1) {
    if (run.phase !== "aiming") break;
    if (Math.abs(run.activeX) <= tolerance) return run.drop();
    run.update(1 / 240);
  }
  return false;
}

/** Wait for the sweep to reach the far edge, then drop for a guaranteed miss. */
function dropWide(run: StackRun): boolean {
  for (let i = 0; i < 60 * 240; i += 1) {
    if (run.phase !== "aiming") break;
    if (Math.abs(run.activeX) > run.swing - 0.05) return run.drop();
    run.update(1 / 240);
  }
  return false;
}

describe("evaluatePlacement", () => {
  it("scores a dead-centre drop as perfect and snaps it to the middle", () => {
    const result = evaluatePlacement({
      offset: 0.04,
      radius: 1.5,
      tolerance: 0.15,
      combo: 0,
      perfects: 0,
    });
    expect(result.kind).toBe("perfect");
    expect(result.centerShift).toBe(0);
    expect(result.combo).toBe(1);
    expect(result.points).toBe(TUNING.scorePerfect);
    expect(result.radius).toBe(1.5);
    expect(result.stabilised).toBe(false);
  });

  it("keeps the exact tolerance boundary inside the perfect window", () => {
    const inside = evaluatePlacement({ offset: 0.15, radius: 1.5, tolerance: 0.15, combo: 0, perfects: 0 });
    const outside = evaluatePlacement({ offset: 0.1501, radius: 1.5, tolerance: 0.15, combo: 0, perfects: 0 });
    expect(inside.kind).toBe("perfect");
    expect(outside.kind).toBe("good");
  });

  it("pays more for longer perfect combos, up to the cap", () => {
    const third = evaluatePlacement({ offset: 0, radius: 1.5, tolerance: 0.15, combo: 3, perfects: 3 });
    const capped = evaluatePlacement({ offset: 0, radius: 1.5, tolerance: 0.15, combo: 20, perfects: 20 });
    expect(third.combo).toBe(4);
    expect(third.points).toBe(TUNING.scorePerfect + TUNING.comboBonus * 3);
    expect(capped.points).toBe(TUNING.scorePerfect + TUNING.comboBonus * TUNING.comboCap);
  });

  it("grows the basket back on every third perfect, never past the base size", () => {
    const stabilised = evaluatePlacement({ offset: 0, radius: 1.0, tolerance: 0.15, combo: 2, perfects: 2 });
    expect(stabilised.stabilised).toBe(true);
    expect(stabilised.radius).toBeCloseTo(1.0 + TUNING.stabiliseGrow, 6);

    const capped = evaluatePlacement({ offset: 0, radius: TUNING.baseRadius, tolerance: 0.15, combo: 2, perfects: 2 });
    expect(capped.radius).toBe(TUNING.baseRadius);
  });

  it("trims the overhang and re-centres the basket on a partial hit", () => {
    const result = evaluatePlacement({ offset: 0.6, radius: 1.5, tolerance: 0.15, combo: 5, perfects: 5 });
    expect(result.kind).toBe("good");
    expect(result.radius).toBeCloseTo(1.2, 6);
    expect(result.centerShift).toBeCloseTo(0.3, 6);
    expect(result.points).toBe(TUNING.scoreGood);
    expect(result.combo).toBe(0);
  });

  it("is a miss when the basket does not overlap at all", () => {
    expect(evaluatePlacement({ offset: 1.5, radius: 1.5, tolerance: 0.15, combo: 2, perfects: 2 }).kind).toBe("miss");
    expect(evaluatePlacement({ offset: -2.2, radius: 1.5, tolerance: 0.15, combo: 0, perfects: 0 }).kind).toBe("miss");
  });

  it("is a miss when the trimmed basket would be too small to stand", () => {
    const result = evaluatePlacement({ offset: 0.3, radius: 0.4, tolerance: 0.05, combo: 0, perfects: 0 });
    expect(result.radius - 0.15).toBeLessThan(TUNING.minRadius);
    expect(result.kind).toBe("miss");
  });

  it("scales the perfect window with the basket but keeps a floor", () => {
    expect(toleranceFor(1.5)).toBeCloseTo(0.15, 6);
    expect(toleranceFor(0.4)).toBe(TUNING.minTolerance);
  });
});

describe("dim sum order and seeds", () => {
  it("has ten distinct dim sum", () => {
    expect(DIM_SUM).toHaveLength(10);
    expect(new Set(DIM_SUM.map((item) => item.id)).size).toBe(10);
  });

  it("gives the same daily seed for a day and a different one for another", () => {
    expect(dailySeed("2026-11-29")).toBe(dailySeed("2026-11-29"));
    expect(dailySeed("2026-11-29")).not.toBe(dailySeed("2026-11-30"));
  });

  it("reads the Hong Kong calendar day, not UTC", () => {
    // 2026-11-29 15:30 UTC is already 23:30 in Hong Kong.
    expect(hkDateKey(new Date("2026-11-29T15:30:00Z"))).toBe("2026-11-29");
    // 2026-11-29 17:00 UTC is 01:00 on 30 November in Hong Kong.
    expect(hkDateKey(new Date("2026-11-29T17:00:00Z"))).toBe("2026-11-30");
  });

  it("shuffles the same way for the same seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(triangleWave(0.5)).toBe(0);
    expect(triangleWave(0)).toBe(-1);
    expect(triangleWave(1)).toBe(1);
  });
});

describe("StackRun", () => {
  it("starts with the first basket dead centre", () => {
    const run = new StackRun("endless", 7);
    expect(run.phase).toBe("aiming");
    expect(run.height).toBe(0);
    expect(run.score).toBe(0);
    expect(run.activeX).toBeCloseTo(0, 6);
    expect(run.topRadius).toBe(TUNING.baseRadius);
  });

  it("drops, lands and scores a perfect when tapped at the start", () => {
    const run = new StackRun("endless", 7);
    expect(run.drop()).toBe(true);
    expect(run.phase).toBe("falling");
    expect(run.drop()).toBe(false); // one basket at a time

    advance(run, TUNING.fallDuration + 0.01);
    expect(run.phase).toBe("settling");
    expect(run.height).toBe(1);
    expect(run.perfects).toBe(1);
    expect(run.score).toBe(TUNING.scorePerfect);
    expect(run.tower).toHaveLength(2);
    expect(run.towerTopY).toBeCloseTo(TUNING.steamerHeight, 6);

    const events = run.drainEvents();
    expect(events.some((event) => event.type === "place" && event.kind === "perfect")).toBe(true);
    expect(events.some((event) => event.type === "unlock")).toBe(true);
  });

  it("hands over a new basket on the next layer after settling", () => {
    const run = new StackRun("endless", 7);
    run.drop();
    advance(run, TUNING.fallDuration + TUNING.settleDuration + 0.02);
    expect(run.phase).toBe("aiming");
    expect(run.height).toBe(1);
    expect(run.snapshot().activeDimSum).toBeTruthy();
  });

  it("counts ten layers, then pays the milestone bonus", () => {
    const run = new StackRun("endless", 1234);
    for (let layer = 0; layer < 10; layer += 1) {
      expect(dropNearCentre(run)).toBe(true);
      advance(run, TUNING.fallDuration + TUNING.settleDuration + 0.02);
    }
    expect(run.height).toBe(10);
    const base = TUNING.scorePerfect * 10;
    expect(run.score).toBeGreaterThanOrEqual(base + TUNING.milestoneBonus);
    const events = run.drainEvents();
    expect(events.some((event) => event.type === "milestone" && event.height === 10)).toBe(true);
  });

  it("shrinks the stack after a partial hit and resets the combo", () => {
    const run = new StackRun("endless", 99);
    dropNearCentre(run);
    advance(run, TUNING.fallDuration + TUNING.settleDuration + 0.02);
    expect(run.combo).toBe(1);

    // nudge the moving basket off centre by a known amount
    for (let i = 0; i < 60 * 240; i += 1) {
      if (Math.abs(run.activeX) > 0.4 && Math.abs(run.activeX) < 0.7) break;
      run.update(1 / 240);
    }
    const before = run.topRadius;
    run.drop();
    advance(run, TUNING.fallDuration + 0.02);
    expect(run.goods).toBe(1);
    expect(run.combo).toBe(0);
    expect(run.topRadius).toBeLessThan(before);
    expect(run.score).toBe(TUNING.scorePerfect + TUNING.scoreGood);
  });

  it("topples on a wide miss and ends the run after the collapse", () => {
    const run = new StackRun("endless", 5);
    dropNearCentre(run);
    advance(run, TUNING.fallDuration + TUNING.settleDuration + 0.02);
    expect(run.height).toBe(1);

    expect(dropWide(run)).toBe(true);
    advance(run, TUNING.fallDuration + 0.02);
    expect(run.phase).toBe("collapsing");
    const toppling = run.drainEvents();
    expect(toppling.some((event) => event.type === "topple")).toBe(true);

    advance(run, TUNING.collapseDuration + 0.05);
    expect(run.phase).toBe("over");
    const over = run.drainEvents().find((event) => event.type === "over") as RunEvent | undefined;
    expect(over && over.type === "over" ? over.reason : undefined).toBe("topple");
  });

  it("ends a speed run when the clock runs out, keeping the score", () => {
    const run = new StackRun("speed", 3);
    expect(run.timeLeft).toBe(TUNING.speedModeDuration);
    dropNearCentre(run);
    advance(run, TUNING.fallDuration + TUNING.settleDuration + 0.02);
    const scored = run.score;
    advance(run, TUNING.speedModeDuration);
    expect(run.phase).toBe("over");
    expect(run.timeLeft).toBe(0);
    expect(run.score).toBe(scored);
    const over = run.drainEvents().find((event) => event.type === "over");
    expect(over && over.type === "over" ? over.reason : undefined).toBe("time");
  });

  it("does not tick the clock outside the speed mode", () => {
    const run = new StackRun("endless", 3);
    advance(run, 5);
    expect(run.timeLeft).toBe(-1);
    expect(run.phase).toBe("aiming");
  });

  it("runs the same daily challenge twice, move for move", () => {
    const first = StackRun.daily("2026-11-29");
    const second = StackRun.daily("2026-11-29");
    const snaps: RunSnapshot[] = [];

    for (let layer = 0; layer < 6; layer += 1) {
      const dropTime = 0.1 + layer * 0.23;
      advance(first, dropTime);
      advance(second, dropTime);
      expect(first.activeX).toBeCloseTo(second.activeX, 9);
      expect(first.snapshot().activeDimSum).toBe(second.snapshot().activeDimSum);
      first.drop();
      second.drop();
      advance(first, TUNING.fallDuration + TUNING.settleDuration + 0.05);
      advance(second, TUNING.fallDuration + TUNING.settleDuration + 0.05);
      snaps.push(first.snapshot());
      expect(first.snapshot()).toEqual(second.snapshot());
      if (first.phase === "over") break;
    }

    expect(snaps.length).toBeGreaterThan(0);
    expect(first.seed).toBe(dailySeed("2026-11-29"));
  });

  it("gives a different challenge on a different day", () => {
    const today = StackRun.daily("2026-11-29");
    const tomorrow = StackRun.daily("2026-11-30");
    expect(today.seed).not.toBe(tomorrow.seed);

    const order = (run: StackRun) => {
      const ids: string[] = [];
      const result = run as unknown as { sequence: string[] };
      ids.push(...result.sequence);
      return ids.join(",");
    };
    expect(order(today)).not.toBe(order(tomorrow));
  });
});

describe("save file", () => {
  it("records a new best, unlocks dim sum and counts plays", () => {
    const before = emptySave();
    const outcome = recordRun(
      before,
      { mode: "endless", score: 320, height: 14, perfects: 6, dateKey: "2026-11-29" },
      ["har-gow", "siu-mai"],
    );
    expect(outcome.newBest).toBe(true);
    expect(outcome.save.best.endless).toBe(320);
    expect(outcome.save.plays).toBe(1);
    expect(outcome.save.totalPerfects).toBe(6);
    expect(outcome.save.unlocked).toEqual(["har-gow", "siu-mai"]);
    expect(outcome.unlocked).toHaveLength(2);

    const again = recordRun(
      outcome.save,
      { mode: "endless", score: 120, height: 8, perfects: 2, dateKey: "2026-11-29" },
      ["har-gow"],
    );
    expect(again.newBest).toBe(false);
    expect(again.save.best.endless).toBe(320);
    expect(again.unlocked).toHaveLength(0);
    expect(again.save.plays).toBe(2);
  });

  it("keeps a separate daily board per Hong Kong day", () => {
    const first = recordRun(
      emptySave(),
      { mode: "daily", score: 200, height: 10, perfects: 4, dateKey: "2026-11-29" },
      [],
    );
    const second = recordRun(
      first.save,
      { mode: "daily", score: 90, height: 6, perfects: 2, dateKey: "2026-11-30" },
      [],
    );
    expect(second.save.daily["2026-11-29"]).toBe(200);
    expect(second.save.daily["2026-11-30"]).toBe(90);
    expect(second.save.best.daily).toBe(200);
  });
});
