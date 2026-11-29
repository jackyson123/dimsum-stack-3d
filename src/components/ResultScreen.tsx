"use client";

import { DIM_SUM_BY_ID, MODE_LABEL, type DimSumId } from "@/lib/game/constants";
import type { Mode } from "@/lib/game/engine";
import type { RunResult } from "./types";
import { BookIcon, HomeIcon, RestartIcon, SparkIcon, TrophyIcon } from "./icons";

interface ResultScreenProps {
  result: RunResult;
  best: number;
  onAgain: () => void;
  onMenu: () => void;
  onCodex: () => void;
  onSwitchMode: (mode: Mode) => void;
}

const OTHER_MODES: Mode[] = ["endless", "speed", "daily"];

export default function ResultScreen({
  result,
  best,
  onAgain,
  onMenu,
  onCodex,
  onSwitchMode,
}: ResultScreenProps) {
  const unlocked = result.unlocked as DimSumId[];
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center overflow-y-auto bg-gradient-to-t from-black/80 via-black/45 to-transparent px-4 pb-4 sm:items-center sm:pb-6">
      <div className="panel animate-fade-up w-full max-w-[420px] p-5 sm:p-6" data-testid="result-panel">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow" data-testid="result-reason">
              {result.reason === "time" ? "TIME UP · 時間到" : "TOPPLE · 蒸籠塔倒咗"}
            </p>
            <h2 className="font-display mt-1 text-[26px] leading-tight font-black text-[color:var(--ink)]">
              疊到 {result.height} 層
            </h2>
            <p className="mt-0.5 text-[11.5px] text-[color:var(--ink-dim)]">
              {MODE_LABEL[result.mode].name} · {MODE_LABEL[result.mode].en}
            </p>
          </div>
          {result.newBest ? (
            <span className="animate-pulse-soft flex items-center gap-1 rounded-full border border-[#ffcf7a80] bg-[#ffcf7a24] px-2.5 py-1 text-[10.5px] font-black text-[color:var(--gold)]">
              <TrophyIcon width={13} height={13} />
              新紀錄
            </span>
          ) : null}
        </div>

        <div className="mt-4 flex items-end gap-2">
          <span className="num text-[44px] leading-none font-black text-[color:var(--gold)]" data-testid="result-score">
            {result.score.toLocaleString("en-US")}
          </span>
          <span className="mb-2 text-[11px] text-[color:var(--ink-faint)]">分 · 最佳 {best.toLocaleString("en-US")}</span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="panel-flat px-2.5 py-2 text-center">
            <p className="eyebrow">完美</p>
            <p className="num mt-0.5 text-[16px] font-bold text-[color:var(--ink)]">{result.perfects}</p>
          </div>
          <div className="panel-flat px-2.5 py-2 text-center">
            <p className="eyebrow">連擊</p>
            <p className="num mt-0.5 text-[16px] font-bold text-[color:var(--ink)]">×{result.bestCombo}</p>
          </div>
          <div className="panel-flat px-2.5 py-2 text-center">
            <p className="eyebrow">層數</p>
            <p className="num mt-0.5 text-[16px] font-bold text-[color:var(--ink)]">{result.height}</p>
          </div>
        </div>

        {unlocked.length > 0 ? (
          <div className="mt-3 rounded-[14px] border border-[#86d3ad40] bg-[#86d3ad12] px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.14em] text-[#a9ecc9]">
              <SparkIcon width={13} height={13} />
              新點心解鎖
            </p>
            <p className="mt-1 text-[12.5px] text-[color:var(--ink)]">
              {unlocked.map((id) => `${DIM_SUM_BY_ID[id].name} ${DIM_SUM_BY_ID[id].en}`).join("、")}
            </p>
          </div>
        ) : null}

        <div className="mt-4 space-y-2">
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary flex-1" onClick={onAgain} data-testid="play-again">
              <RestartIcon width={15} height={15} />
              再玩一次
            </button>
            <button type="button" className="btn" onClick={onMenu} data-testid="back-menu" aria-label="返回主頁">
              <HomeIcon width={15} height={15} />
            </button>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn flex-1" onClick={onCodex} data-testid="result-codex">
              <BookIcon width={15} height={15} />
              圖鑑
            </button>
            {OTHER_MODES.filter((m) => m !== result.mode).map((m) => (
              <button
                key={m}
                type="button"
                className="btn flex-1"
                onClick={() => onSwitchMode(m)}
                data-testid={`switch-${m}`}
              >
                {MODE_LABEL[m].name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
