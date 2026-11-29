"use client";

import { CloseIcon } from "./icons";

interface HowToPlayProps {
  onClose: () => void;
}

const RULES: Array<{ tag: string; title: string; body: string }> = [
  {
    tag: "01",
    title: "撳一下落籠",
    body: "蒸籠會左右移動。撳畫面、點滑鼠或者按空白鍵，蒸籠就會跌落去。",
  },
  {
    tag: "02",
    title: "正中就係完美",
    body: "對得正中會發金光，連擊越多每次加分越多；每連續三個完美，蒸籠會稍微變返大，企得更穩。",
  },
  {
    tag: "03",
    title: "歪咗就削邊",
    body: "疊歪就會削走突出嘅部分，蒸籠越疊越細。削到太細，或者完全疊空，蒸籠塔就會塌。",
  },
  {
    tag: "04",
    title: "疊穿屋頂",
    body: "疊得越高，鏡頭會由茶樓升上維港夜空。越高越刺激，速度亦會加快。",
  },
];

export default function HowToPlay({ onClose }: HowToPlayProps) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-6 backdrop-blur-[4px]">
      <div className="panel animate-fade-up w-full max-w-[420px] p-5" data-testid="howto-modal">
        <div className="flex items-start justify-between">
          <div>
            <p className="eyebrow">HOW TO PLAY</p>
            <h2 className="font-display mt-0.5 text-[23px] font-black text-[color:var(--ink)]">點心點樣疊？</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉玩法" data-testid="close-howto">
            <CloseIcon />
          </button>
        </div>
        <div className="mt-3 space-y-2.5">
          {RULES.map((rule) => (
            <div key={rule.tag} className="flex gap-3">
              <span className="num mt-0.5 text-[11px] font-bold text-[color:var(--gold)]">{rule.tag}</span>
              <div>
                <p className="text-[13px] font-black text-[color:var(--ink)]">{rule.title}</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-[color:var(--ink-dim)]">{rule.body}</p>
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-primary mt-5 w-full" onClick={onClose}>
          明白，開籠
        </button>
      </div>
    </div>
  );
}
