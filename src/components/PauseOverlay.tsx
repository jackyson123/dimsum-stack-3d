"use client";

import { HomeIcon, PlayIcon, RestartIcon } from "./icons";

interface PauseOverlayProps {
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

export default function PauseOverlay({ onResume, onRestart, onMenu }: PauseOverlayProps) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 px-5 backdrop-blur-[3px]">
      <div className="panel animate-fade-up w-full max-w-[340px] p-6 text-center" data-testid="pause-overlay">
        <p className="eyebrow">PAUSED</p>
        <h2 className="font-display mt-1 text-[28px] font-black text-[color:var(--ink)]">歇一歇 · 飲啖茶</h2>
        <p className="mt-1 text-[12px] text-[color:var(--ink-dim)]">蒸籠停喺半空，隨時可以再落。</p>
        <div className="mt-5 space-y-2">
          <button type="button" className="btn btn-primary w-full" onClick={onResume} data-testid="resume">
            <PlayIcon width={15} height={15} />
            繼續
          </button>
          <div className="flex gap-2">
            <button type="button" className="btn flex-1" onClick={onRestart} data-testid="restart-pause">
              <RestartIcon width={15} height={15} />
              重新開始
            </button>
            <button type="button" className="btn flex-1" onClick={onMenu} data-testid="menu-pause">
              <HomeIcon width={15} height={15} />
              主頁
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
