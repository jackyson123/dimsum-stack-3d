import { expect, test, type Page } from "@playwright/test";

/**
 * End-to-end checks for 點心疊疊樂 3D.
 * Headless Chromium runs WebGL through SwiftShader, so these tests assert the
 * game state and layout, never the frame rate.
 */

type Snapshot = {
  mode: string;
  phase: string;
  score: number;
  height: number;
  combo: number;
  timeLeft: number;
  activeX: number;
  activeDimSum: string | null;
};

declare global {
  interface Window {
    __dimsum?: { snapshot: () => Snapshot | null };
  }
}

async function collectErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  return errors;
}

const snapshot = (page: Page) => page.evaluate(() => window.__dimsum?.snapshot?.() ?? null);

async function tapStage(page: Page): Promise<void> {
  const box = await page.getByTestId("stage").boundingBox();
  if (!box) throw new Error("stage has no box");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.55);
}

async function waitForAim(page: Page, near: number): Promise<void> {
  await page.waitForFunction(
    (limit) => {
      const state = window.__dimsum?.snapshot?.();
      return Boolean(state && state.phase === "aiming" && Math.abs(state.activeX) < limit);
    },
    near,
    { timeout: 60_000, polling: 80 },
  );
}

async function waitForWide(page: Page, limit: number): Promise<boolean> {
  return page
    .waitForFunction(
      (edge) => {
        const state = window.__dimsum?.snapshot?.();
        return Boolean(state && state.phase === "aiming" && Math.abs(state.activeX) > edge);
      },
      limit,
      { timeout: 25_000, polling: 40 },
    )
    .then(() => true)
    .catch(() => false);
}

/** Drop baskets at the far edge until the tower finally goes. */
async function forceTopple(page: Page): Promise<boolean> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const ready = await waitForWide(page, 1.66);
    if (!ready) continue;
    await tapStage(page);
    const over = await page
      .waitForFunction(() => window.__dimsum?.snapshot?.()?.phase === "over", undefined, {
        timeout: 15_000,
        polling: 80,
      })
      .then(() => true)
      .catch(() => false);
    if (over) return true;
  }
  return false;
}

test("boots the teahouse with WebGL and a clean console", async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto("/");

  await expect(page.getByTestId("game-canvas")).toBeVisible();
  await expect(page.getByRole("heading", { name: "點心疊疊樂" })).toBeVisible();
  await expect(page.getByTestId("start-endless")).toBeVisible();
  await expect(page.getByTestId("start-speed")).toBeVisible();
  await expect(page.getByTestId("start-daily")).toBeVisible();

  const gl = await page.evaluate(() => {
    const canvas = document.querySelector('[data-testid="game-canvas"]') as HTMLCanvasElement | null;
    if (!canvas) return null;
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    return { width: canvas.width, height: canvas.height, hasContext: Boolean(context) };
  });
  expect(gl?.hasContext).toBe(true);
  expect(gl?.width ?? 0).toBeGreaterThan(200);
  expect(gl?.height ?? 0).toBeGreaterThan(200);

  await page.waitForTimeout(2500);
  expect(errors).toEqual([]);
});

test("drops a steamer, scores and keeps the HUD live", async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto("/");
  await page.getByTestId("start-endless").click();
  await expect(page.getByTestId("hud-score")).toBeVisible();
  await expect(page.getByTestId("hud-mode")).toContainText("無盡疊高");

  await waitForAim(page, 0.3);
  await tapStage(page);

  await page.waitForFunction(() => (window.__dimsum?.snapshot?.()?.height ?? 0) >= 1, undefined, {
    timeout: 30_000,
    polling: 80,
  });

  const state = await snapshot(page);
  expect(state?.height).toBeGreaterThanOrEqual(1);
  expect(state?.score).toBeGreaterThan(0);
  await expect(page.getByTestId("hud-score")).not.toHaveText("0");
  await expect(page.getByTestId("hud-height")).not.toHaveText("0");

  await page.waitForTimeout(800);
  expect(errors).toEqual([]);
});

test("pauses, resumes and restarts from the pause card", async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto("/");
  await page.getByTestId("start-endless").click();

  await page.getByTestId("hud-pause").click();
  await expect(page.getByTestId("pause-overlay")).toBeVisible();
  await expect(page.getByTestId("resume")).toBeVisible();

  const frozen = await snapshot(page);
  await page.waitForTimeout(1200);
  const stillFrozen = await snapshot(page);
  expect(stillFrozen?.activeX).toBe(frozen?.activeX);
  expect(stillFrozen?.score).toBe(frozen?.score);

  await page.getByTestId("resume").click();
  await expect(page.getByTestId("pause-overlay")).toHaveCount(0);

  await page.getByTestId("hud-pause").click();
  await page.getByTestId("restart-pause").click();
  await expect(page.getByTestId("hud-score")).toHaveText("0");

  expect(errors).toEqual([]);
});

test("opens the dim sum codex with ten entries", async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto("/");
  await page.getByTestId("open-codex").click();
  await expect(page.getByTestId("codex-modal")).toBeVisible();

  const cards = page.locator('[data-testid^="codex-"][data-unlocked]');
  await expect(cards).toHaveCount(10);
  await expect(page.getByTestId("codex-har-gow")).toHaveAttribute("data-unlocked", "false");
  await expect(page.getByTestId("codex-xiao-long-bao")).toContainText("未解鎖");

  await page.getByTestId("close-codex").click();
  await expect(page.getByTestId("codex-modal")).toHaveCount(0);

  expect(errors).toEqual([]);
});

test("runs the 60 second challenge with a countdown", async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto("/");
  await page.getByTestId("start-speed").click();

  await expect(page.getByTestId("hud-timer")).toBeVisible();
  await expect(page.getByTestId("hud-mode")).toContainText("60 秒");
  await expect(page.getByTestId("hud-timer")).toHaveText(/^\d:\d{2}$/);

  const state = await snapshot(page);
  expect(state?.mode).toBe("speed");
  expect(state?.timeLeft).toBeLessThanOrEqual(60);
  expect(state?.timeLeft).toBeGreaterThan(0);

  expect(errors).toEqual([]);
});

test("starts the daily challenge with the Hong Kong seed", async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto("/");
  await page.getByTestId("start-daily").click();
  await expect(page.getByTestId("hud-mode")).toContainText("每日同款");

  const state = await snapshot(page);
  expect(state?.mode).toBe("daily");
  await page.waitForTimeout(600);
  expect(errors).toEqual([]);
});

test("topples, shows the score card and plays again", async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await collectErrors(page);
  await page.goto("/");
  await page.getByTestId("start-endless").click();

  // drop baskets far off centre on purpose until the tower goes
  expect(await forceTopple(page)).toBe(true);

  await expect(page.getByTestId("result-panel")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("result-reason")).toContainText("TOPPLE");
  await expect(page.getByTestId("result-score")).toBeVisible();

  await page.getByTestId("play-again").click();
  await expect(page.getByTestId("result-panel")).toHaveCount(0);
  await expect(page.getByTestId("hud-score")).toHaveText("0");
  await expect(page.getByTestId("hud-height")).toHaveText("0");

  expect(errors).toEqual([]);
});

test("keeps HUD controls inside the viewport", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("start-endless").click();
  await expect(page.getByTestId("hud-score")).toBeVisible();

  const viewport = page.viewportSize();
  if (!viewport) throw new Error("no viewport");
  for (const id of ["hud-score", "hud-pause", "hud-sound", "hud-hint"]) {
    const box = await page.getByTestId(id).boundingBox();
    expect(box, id).not.toBeNull();
    if (!box) continue;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
  }

  // the title screen fits too
  await page.getByTestId("hud-pause").click();
  await page.getByTestId("menu-pause").click();
  await expect(page.getByTestId("start-endless")).toBeVisible();
  const titleBox = await page.getByTestId("mode-list").boundingBox();
  expect(titleBox).not.toBeNull();
  if (titleBox) {
    expect(titleBox.x + titleBox.width).toBeLessThanOrEqual(viewport.width + 1);
  }
});
