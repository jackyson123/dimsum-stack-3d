"use client";

import { DIM_SUM, RARITY_LABEL, type DimSumId } from "@/lib/game/constants";
import { CloseIcon } from "./icons";

interface CodexModalProps {
  unlocked: DimSumId[];
  thumbs: Record<string, string>;
  onClose: () => void;
}

export default function CodexModal({ unlocked, thumbs, onClose }: CodexModalProps) {
  const count = unlocked.length;
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-6 backdrop-blur-[4px]">
      <div className="panel animate-fade-up flex max-h-full w-full max-w-[720px] flex-col overflow-hidden" data-testid="codex-modal">
        <div className="flex items-start justify-between gap-3 border-b border-[color:var(--edge)] px-5 py-4">
          <div>
            <p className="eyebrow">DIM SUM CODEX</p>
            <h2 className="font-display mt-0.5 text-[24px] font-black text-[color:var(--ink)]">點心圖鑑</h2>
            <p className="mt-0.5 text-[11.5px] text-[color:var(--ink-dim)]">
              每疊上一款新點心就會自動記錄，共 {DIM_SUM.length} 款。
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉圖鑑" data-testid="close-codex">
              <CloseIcon />
            </button>
          </div>
        </div>

        <div className="px-5 pt-3">
          <div className="flex items-center justify-between text-[10.5px] font-bold text-[color:var(--ink-faint)]">
            <span className="num text-[color:var(--gold)]">
              {count} / {DIM_SUM.length}
            </span>
            <span>{Math.round((count / DIM_SUM.length) * 100)}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ffd88f] to-[#d99a3f] transition-[width] duration-300"
              style={{ width: `${(count / DIM_SUM.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 overflow-y-auto p-5 sm:grid-cols-3 lg:grid-cols-4">
          {DIM_SUM.map((item) => {
            const open = unlocked.includes(item.id);
            const thumb = thumbs[item.id];
            return (
              <div
                key={item.id}
                className={`relative overflow-hidden rounded-[16px] border p-3 transition ${
                  open
                    ? "border-[color:var(--edge)] bg-[linear-gradient(150deg,rgba(58,33,17,0.75),rgba(26,15,8,0.65))]"
                    : "border-white/8 bg-black/30"
                }`}
                data-testid={`codex-${item.id}`}
                data-unlocked={open ? "true" : "false"}
              >
                <div className="relative mx-auto flex h-[84px] w-full items-center justify-center">
                  {open ? (
                    thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt={item.name} className="h-[84px] w-[84px] object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)]" />
                    ) : (
                      <span
                        className="flex h-16 w-16 items-center justify-center rounded-full text-[22px] font-black"
                        style={{ background: `${item.accent}26`, color: item.accent }}
                      >
                        {item.name.slice(0, 1)}
                      </span>
                    )
                  ) : (
                    <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[24px] font-black text-white/20">
                      ？
                    </span>
                  )}
                </div>
                <p className={`mt-1 text-center text-[13px] font-black ${open ? "text-[color:var(--ink)]" : "text-white/30"}`}>
                  {open ? item.name : "未解鎖"}
                </p>
                <p className="mt-0.5 text-center text-[9.5px] font-bold tracking-[0.12em] text-[color:var(--ink-faint)]">
                  {open ? item.en.toUpperCase() : "LOCKED"}
                </p>
                {open ? (
                  <>
                    <span
                      className="mt-1.5 block w-fit rounded-full px-1.5 py-0.5 text-[9px] font-black"
                      style={{ background: `${item.accent}22`, color: item.accent }}
                    >
                      {RARITY_LABEL[item.rarity]}
                    </span>
                    <p className="mt-1.5 line-clamp-3 text-[10.5px] leading-relaxed text-[color:var(--ink-dim)]">{item.note}</p>
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
