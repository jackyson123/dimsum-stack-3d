"use client";

import { MODE_LABEL } from "@/lib/game/constants";
import type { Mode } from "@/lib/game/engine";
import type { SaveData } from "@/lib/game/storage";
import { BambooIcon, BookIcon, CalendarIcon, ClockIcon, InfoIcon, TrophyIcon, VolumeOffIcon, VolumeOnIcon } from "./icons";

interface TitleScreenProps {
  save: SaveData;
  dateKey: string;
  unlockedCount: number;
  totalDimSum: number;
  muted: boolean;
  onStart: (mode: Mode) => void;
  onCodex: () => void;
  onHowTo: () => void;
  onToggleMute: () => void;
}

const MODE_META: Array<{ mode: Mode; icon: typeof BambooIcon; accent: string }> = [
  { mode: "endless", icon: BambooIcon, accent: "#ffcf7a" },
  { mode: "speed", icon: ClockIcon, accent: "#ff9a6b" },
  { mode: "daily", icon: CalendarIcon, accent: "#86d3ad" },
];

export default function TitleScreen({
  save,
  dateKey,
  unlockedCount,
  totalDimSum,
  muted,
  onStart,
  onCodex,
  onHowTo,
  onToggleMute,
}: TitleScreenProps) {
  return (
    <div className="absolute inset-0 z-20 overflow-y-auto">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,rgba(20,10,4,0.25),rgba(10,5,2,0.82)_70%,rgba(8,4,2,0.94))]" />
      <div className="relative flex min-h-full items-center justify-center px-5 py-8 md:justify-start md:pl-[6vw]">
        <div className="animate-fade-up w-full max-w-[540px]">
          <div className="mb-6 flex items-center gap-3">
            <span className="seal h-11 w-11 text-[13px] leading-[15px] text-center">
              點
              <br />
              心
            </span>
            <div>
              <p className="eyebrow">香港茶樓 · 一撳即疊</p>
              <p className="mt-1 text-[11px] tracking-[0.34em] text-[color:var(--ink-faint)]">DIM SUM STACK 3D</p>
            </div>
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                className="icon-btn"
                onClick={onToggleMute}
                aria-label={muted ? "開啟音效" : "關閉音效"}
                data-testid="title-sound"
              >
                {muted ? <VolumeOffIcon /> : <VolumeOnIcon />}
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={onHowTo}
                aria-label="玩法"
                data-testid="title-howto"
              >
                <InfoIcon />
              </button>
            </div>
          </div>

          <h1 className="title-gold font-display text-[44px] leading-[1.05] font-black tracking-[0.02em] sm:text-[54px]">
            點心疊疊樂
          </h1>
          <p className="mt-2 max-w-[420px] text-[13px] leading-relaxed text-[color:var(--ink-dim)]">
            一籠一籠疊上去。疊穿茶樓屋頂，直上維港夜空 —— 十款點心等你解鎖。
          </p>

          <div className="mt-6 space-y-2.5" data-testid="mode-list">
            {MODE_META.map(({ mode, icon: Icon, accent }) => {
              const label = MODE_LABEL[mode];
              const best = mode === "daily" ? (save.daily[dateKey] ?? 0) : save.best[mode];
              return (
                <button
                  key={mode}
                  type="button"
                  className="mode-card"
                  onClick={() => onStart(mode)}
                  data-testid={`start-${mode}`}
                  aria-label={`開始 ${label.name}`}
                >
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] border"
                    style={{
                      borderColor: `${accent}55`,
                      background: `linear-gradient(150deg, ${accent}26, transparent 70%)`,
                      color: accent,
                    }}
                  >
                    <Icon width={21} height={21} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className="font-display text-[17px] font-black tracking-wide text-[color:var(--ink)]">
                        {label.name}
                      </span>
                      <span className="text-[10px] font-bold tracking-[0.16em] text-[color:var(--ink-faint)]">
                        {label.en}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-[11.5px] text-[color:var(--ink-dim)]">
                      {mode === "daily" ? `${dateKey} · 全港同一個序列` : label.blurb}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="eyebrow block">BEST</span>
                    <span className="num block text-[16px] font-bold text-[color:var(--gold)]">
                      {best > 0 ? best.toLocaleString("en-US") : "—"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" className="btn" onClick={onCodex} data-testid="open-codex">
              <BookIcon width={16} height={16} />
              點心圖鑑
              <span className="num ml-1 text-[11px] text-[color:var(--ink-faint)]">
                {unlockedCount}/{totalDimSum}
              </span>
            </button>
            <span className="chip">
              <TrophyIcon width={13} height={13} />
              完美 {save.totalPerfects}
            </span>
            <span className="chip">已玩 {save.plays} 局</span>
          </div>

          <p className="mt-6 text-[10.5px] leading-relaxed text-[color:var(--ink-faint)]">
            撳一下 / 空白鍵落籠 · 對得正中就會發金光，連擊越多分數越高
          </p>
        </div>
      </div>
    </div>
  );
}
