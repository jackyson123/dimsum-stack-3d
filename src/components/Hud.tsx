"use client";

import { MODE_LABEL } from "@/lib/game/constants";
import type { RunSnapshot } from "@/lib/game/engine";
import type { Toast } from "./types";
import { PauseIcon, VolumeOffIcon, VolumeOnIcon } from "./icons";

interface HudProps {
  snapshot: RunSnapshot;
  best: number;
  muted: boolean;
  paused: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  toasts: Toast[];
  comboFlash: { key: number; combo: number } | null;
}

function formatClock(seconds: number): string {
  const value = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(value / 60);
  const s = value % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function Hud({
  snapshot,
  best,
  muted,
  paused,
  onPause,
  onToggleMute,
  toasts,
  comboFlash,
}: HudProps) {
  const isSpeed = snapshot.mode === "speed";
  const label = MODE_LABEL[snapshot.mode];

  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 sm:p-5">
        <div className="panel pointer-events-auto min-w-[104px] px-3.5 py-2.5 sm:min-w-[128px]">
          <p className="eyebrow">分數</p>
          <p className="num text-[24px] leading-none font-black text-[color:var(--ink)] sm:text-[30px]" data-testid="hud-score">
            {snapshot.score.toLocaleString("en-US")}
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-[10.5px] text-[color:var(--ink-dim)]">
            <span className="num font-bold text-[color:var(--gold)]" data-testid="hud-height">
              {snapshot.height}
            </span>
            層
            <span className="text-[color:var(--ink-faint)]">·</span>
            <span className="num">{best > 0 ? best.toLocaleString("en-US") : "—"}</span>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <span className="chip" data-testid="hud-mode">
            {label.name}
          </span>
          {isSpeed ? (
            <div className="panel min-w-[92px] px-3 py-1.5 text-center">
              <p className="num text-[20px] leading-none font-black text-[color:var(--gold)]" data-testid="hud-timer">
                {formatClock(snapshot.timeLeft)}
              </p>
              <div className="mt-1 h-[3px] w-full overflow-hidden rounded-full bg-white/12">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#ffcf7a] to-[#e0533a] transition-[width] duration-200"
                  style={{ width: `${Math.max(0, Math.min(100, (snapshot.timeLeft / 60) * 100))}%` }}
                />
              </div>
            </div>
          ) : (
            <span className="chip" data-testid="hud-layers">
              目標：越疊越高
            </span>
          )}
          {snapshot.combo >= 2 ? (
            <span
              key={snapshot.combo}
              className="animate-combo rounded-full border border-[#ffcf7a66] bg-[#ffcf7a1f] px-2.5 py-1 text-[11px] font-black tracking-wide text-[color:var(--gold)]"
              data-testid="hud-combo"
            >
              連擊 ×{snapshot.combo}
            </span>
          ) : null}
        </div>

        <div className="pointer-events-auto flex gap-2">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleMute}
            aria-label={muted ? "開啟音效" : "關閉音效"}
            data-testid="hud-sound"
          >
            {muted ? <VolumeOffIcon /> : <VolumeOnIcon />}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onPause}
            aria-label="暫停"
            data-testid="hud-pause"
            disabled={paused}
          >
            <PauseIcon />
          </button>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-[104px] z-30 flex flex-col items-center gap-1.5 sm:top-[132px]">
        {toasts.map((toast) => (
          <span
            key={toast.id}
            className={`animate-toast rounded-full border px-3.5 py-1.5 text-[12px] font-black tracking-wide backdrop-blur ${
              toast.tone === "gold"
                ? "border-[#ffcf7a66] bg-[#ffcf7a24] text-[color:var(--gold)]"
                : toast.tone === "jade"
                  ? "border-[#86d3ad66] bg-[#86d3ad1f] text-[#a9ecc9]"
                  : "border-white/15 bg-black/45 text-[color:var(--ink-dim)]"
            }`}
          >
            {toast.text}
          </span>
        ))}
      </div>

      {comboFlash ? (
        <div className="pointer-events-none absolute inset-x-0 top-[38%] z-30 flex justify-center">
          <span key={comboFlash.key} className="animate-combo text-center">
            <span className="block font-display text-[42px] leading-none font-black text-[color:var(--gold)] drop-shadow-[0_10px_30px_rgba(255,180,80,0.55)] sm:text-[58px]">
              完美
            </span>
            {comboFlash.combo >= 2 ? (
              <span className="num mt-1 block text-[15px] font-bold tracking-[0.3em] text-[#ffe6b6]">
                COMBO ×{comboFlash.combo}
              </span>
            ) : null}
          </span>
        </div>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-5 z-30 flex justify-center">
        <span
          className={`chip animate-hint ${snapshot.phase === "aiming" ? "" : "opacity-0"}`}
          data-testid="hud-hint"
        >
          撳畫面 / 空白鍵 落籠
        </span>
      </div>
    </>
  );
}
