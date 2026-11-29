"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DIM_SUM, type DimSumId } from "@/lib/game/constants";
import type { Mode, RunEvent, RunSnapshot } from "@/lib/game/engine";
import { hkDateKey } from "@/lib/game/rng";
import {
  emptySave,
  loadSave,
  recordRun,
  setMuted as persistMuted,
  type SaveData,
} from "@/lib/game/storage";
import { GameScene } from "@/lib/scene/GameScene";
import { renderDimSumThumbnails } from "@/lib/scene/dimsum";
import CodexModal from "./CodexModal";
import HowToPlay from "./HowToPlay";
import Hud from "./Hud";
import PauseOverlay from "./PauseOverlay";
import ResultScreen from "./ResultScreen";
import TitleScreen from "./TitleScreen";
import type { RunResult, Toast } from "./types";

type Screen = "title" | "playing" | "result";

export default function GameShell() {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<GameScene | null>(null);
  const saveRef = useRef<SaveData>(emptySave());
  const gainedRef = useRef<DimSumId[]>([]);
  const modeRef = useRef<Mode>("endless");
  const dateKeyRef = useRef<string>(hkDateKey(new Date()));
  const toastSeq = useRef(0);
  const flashSeq = useRef(0);
  const flashTimer = useRef<number | null>(null);

  const [save, setSaveState] = useState<SaveData>(() => emptySave());
  const [screen, setScreen] = useState<Screen>("title");
  const [mode, setMode] = useState<Mode>("endless");
  const [snapshot, setSnapshot] = useState<RunSnapshot | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [paused, setPaused] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [comboFlash, setComboFlash] = useState<{ key: number; combo: number } | null>(null);

  const commitSave = useCallback((next: SaveData) => {
    saveRef.current = next;
    setSaveState(next);
  }, []);

  const pushToast = useCallback((text: string, tone: Toast["tone"]) => {
    toastSeq.current += 1;
    const id = toastSeq.current;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 1700);
  }, []);

  const showFlash = useCallback((combo: number) => {
    flashSeq.current += 1;
    setComboFlash({ key: flashSeq.current, combo });
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setComboFlash(null), 720);
  }, []);

  const handleEvent = useCallback(
    (event: RunEvent) => {
      if (event.type === "place") {
        if (event.kind === "perfect") {
          pushToast(`完美 +${event.points}`, "gold");
          showFlash(event.combo);
        } else if (event.kind === "good") {
          pushToast(`削邊 +${event.points}`, "plain");
        } else {
          pushToast("疊空！", "plain");
        }
      } else if (event.type === "milestone") {
        pushToast(`第 ${event.height} 層 · +${event.bonus}`, "jade");
      } else if (event.type === "unlock") {
        if (!gainedRef.current.includes(event.id)) gainedRef.current.push(event.id);
      } else if (event.type === "over") {
        const outcome = recordRun(
          saveRef.current,
          {
            mode: modeRef.current,
            score: event.score,
            height: event.height,
            perfects: event.perfects,
            dateKey: dateKeyRef.current,
          },
          gainedRef.current,
        );
        commitSave(outcome.save);
        setResult({
          mode: modeRef.current,
          reason: event.reason,
          score: event.score,
          height: event.height,
          perfects: event.perfects,
          bestCombo: event.bestCombo,
          newBest: outcome.newBest,
          unlocked: outcome.unlocked,
          dateKey: dateKeyRef.current,
        });
        setPaused(false);
        setScreen("result");
        if (outcome.unlocked.length > 0) {
          window.setTimeout(() => pushToast(`解鎖 ${outcome.unlocked.length} 款新點心`, "jade"), 260);
        }
      }
    },
    [commitSave, pushToast, showFlash],
  );

  // create the WebGL scene once
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const scene = new GameScene(
      host,
      {
        onSnapshot: (next) => setSnapshot(next),
        onEvent: (event) => handleEvent(event),
      },
      saveRef.current.muted,
    );
    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, [handleEvent]);

  // load the save file and today's key
  useEffect(() => {
    const loaded = loadSave();
    saveRef.current = loaded;
    setSaveState(loaded);
    dateKeyRef.current = hkDateKey(new Date());
    sceneRef.current?.setMuted(loaded.muted);
  }, []);

  // Codex thumbnails are rendered on demand: a second WebGL context during
  // play costs GPU memory we would rather spend on the game itself.
  const openCodex = useCallback(() => {
    setCodexOpen(true);
    if (Object.keys(thumbs).length > 0) return;
    window.setTimeout(() => {
      const rendered = renderDimSumThumbnails(168);
      if (Object.keys(rendered).length > 0) setThumbs(rendered);
    }, 80);
  }, [thumbs]);

  const startMode = useCallback((next: Mode) => {
    modeRef.current = next;
    gainedRef.current = [];
    setMode(next);
    setResult(null);
    setPaused(false);
    setComboFlash(null);
    setScreen("playing");
    sceneRef.current?.start(next);
  }, []);

  const pause = useCallback(() => {
    if (screen !== "playing") return;
    sceneRef.current?.setPaused(true);
    setPaused(true);
  }, [screen]);

  const resume = useCallback(() => {
    sceneRef.current?.setPaused(false);
    setPaused(false);
  }, []);

  const toMenu = useCallback(() => {
    sceneRef.current?.setPaused(false);
    sceneRef.current?.menu();
    setPaused(false);
    setResult(null);
    setScreen("title");
    setComboFlash(null);
  }, []);

  const restart = useCallback(() => {
    sceneRef.current?.setPaused(false);
    setPaused(false);
    setResult(null);
    setScreen("playing");
    sceneRef.current?.start(modeRef.current);
  }, []);

  const toggleMute = useCallback(() => {
    const next = persistMuted(saveRef.current, !saveRef.current.muted);
    commitSave(next);
    sceneRef.current?.setMuted(next.muted);
    if (!next.muted) sceneRef.current?.sound.ui();
  }, [commitSave]);

  const drop = useCallback(() => {
    sceneRef.current?.drop();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code === "Space" || event.code === "Enter" || event.code === "ArrowDown") {
        if (screen === "playing" && !paused && !codexOpen && !howOpen) {
          event.preventDefault();
          drop();
        }
      } else if (event.key === "Escape" || event.code === "KeyP") {
        if (codexOpen) setCodexOpen(false);
        else if (howOpen) setHowOpen(false);
        else if (screen === "playing") {
          if (paused) resume();
          else pause();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, paused, codexOpen, howOpen, drop, pause, resume]);

  useEffect(() => {
    const onHide = () => {
      if (document.hidden && screen === "playing" && !paused) pause();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [screen, paused, pause]);

  const activeMode = screen === "result" && result ? result.mode : mode;
  const currentBest =
    activeMode === "daily" ? (save.daily[dateKeyRef.current] ?? 0) : save.best[activeMode];

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#100804]">
      <div
        ref={hostRef}
        className="absolute inset-0 z-0"
        onPointerDown={(event) => {
          if (screen !== "playing" || paused || codexOpen || howOpen) return;
          event.preventDefault();
          drop();
        }}
        data-testid="stage"
      />

      {screen === "playing" && snapshot ? (
        <Hud
          snapshot={snapshot}
          best={currentBest}
          muted={save.muted}
          paused={paused}
          onPause={pause}
          onToggleMute={toggleMute}
          toasts={toasts}
          comboFlash={comboFlash}
        />
      ) : null}

      {screen === "title" ? (
        <TitleScreen
          save={save}
          dateKey={dateKeyRef.current}
          unlockedCount={save.unlocked.length}
          totalDimSum={DIM_SUM.length}
          muted={save.muted}
          onStart={startMode}
          onCodex={openCodex}
          onHowTo={() => setHowOpen(true)}
          onToggleMute={toggleMute}
        />
      ) : null}

      {paused && screen === "playing" ? (
        <PauseOverlay onResume={resume} onRestart={restart} onMenu={toMenu} />
      ) : null}

      {screen === "result" && result ? (
        <ResultScreen
          result={result}
          best={currentBest}
          onAgain={restart}
          onMenu={toMenu}
          onCodex={openCodex}
          onSwitchMode={startMode}
        />
      ) : null}

      {codexOpen ? (
        <CodexModal unlocked={save.unlocked} thumbs={thumbs} onClose={() => setCodexOpen(false)} />
      ) : null}

      {howOpen ? <HowToPlay onClose={() => setHowOpen(false)} /> : null}
    </div>
  );
}
