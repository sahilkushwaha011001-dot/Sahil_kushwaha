import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameOverlays } from './components/GameOverlays';
import { OfflineIndicator } from './components/OfflineIndicator';
import { GameAudio } from './game/audio';
import { ParticleSystem, renderGame, screenToWorldX } from './game/renderer';
import {
  buildRunSnapshot,
  createSimulationState,
  stepSimulation,
} from './game/simulation';
import type { GamePhase, InputState, RunSnapshot, SimulationState } from './game/types';

const BEST_SCORE_STORAGE_KEY = 'apex_lane_best_score';

function readBestScore(): number {
  try {
    const raw = localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeBestScore(score: number): void {
  try {
    localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(Math.round(score)));
  } catch {
    // Ignore storage failures
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const speedTextRef = useRef<HTMLSpanElement | null>(null);
  const nitroBarRef = useRef<HTMLDivElement | null>(null);

  const initialBest = useRef<number>(readBestScore());
  const initialAutostart = useRef<boolean>(
    typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1'
  );

  const simRef = useRef<SimulationState>(
    createSimulationState(
      initialBest.current,
      initialAutostart.current ? 'playing' : 'title'
    )
  );
  const fxRef = useRef<ParticleSystem>(new ParticleSystem());
  const audioRef = useRef<GameAudio>(new GameAudio());
  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    boost: false,
    pointerActive: false,
    pointerWorldX: 0,
  });
  const keysHeldRef = useRef<Set<string>>(new Set());

  const [phase, setPhase] = useState<GamePhase>(
    initialAutostart.current ? 'playing' : 'title'
  );
  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(initialBest.current);
  const [armor, setArmor] = useState<number>(3);
  const [muted, setMuted] = useState<boolean>(false);
  const [snapshot, setSnapshot] = useState<RunSnapshot | null>(null);

  // Sync body dataset state for testability and shell contract
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  const clearInputs = useCallback(() => {
    keysHeldRef.current.clear();
    inputRef.current.left = false;
    inputRef.current.right = false;
    inputRef.current.boost = false;
    inputRef.current.pointerActive = false;
  }, []);

  const syncInputFromKeys = useCallback(() => {
    const keys = keysHeldRef.current;
    inputRef.current.left = keys.has('ArrowLeft') || keys.has('KeyA');
    inputRef.current.right = keys.has('ArrowRight') || keys.has('KeyD');
    inputRef.current.boost =
      keys.has('Space') ||
      keys.has('ShiftLeft') ||
      keys.has('ShiftRight') ||
      keys.has('ArrowUp') ||
      keys.has('KeyW');
  }, []);

  const startRace = useCallback(() => {
    audioRef.current.unlock();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    clearInputs();
    const best = Math.max(simRef.current.bestScore, readBestScore());
    simRef.current = createSimulationState(best, 'playing');
    fxRef.current.clear();
    document.body.dataset.state = 'playing';
    setSnapshot(null);
    setScore(0);
    setArmor(simRef.current.player.maxArmor);
    setBestScore(best);
    setPhase('playing');
    canvasRef.current?.focus();
  }, [clearInputs]);

  const returnToTitle = useCallback(() => {
    clearInputs();
    const best = Math.max(simRef.current.bestScore, readBestScore());
    simRef.current = createSimulationState(best, 'title');
    fxRef.current.clear();
    document.body.dataset.state = 'title';
    setSnapshot(null);
    setScore(0);
    setArmor(simRef.current.player.maxArmor);
    setBestScore(best);
    setPhase('title');
  }, [clearInputs]);

  const togglePause = useCallback(() => {
    const sim = simRef.current;
    if (sim.phase === 'playing' && !sim.pendingGameOver) {
      sim.phase = 'paused';
      clearInputs();
      document.body.dataset.state = 'paused';
      setPhase('paused');
    } else if (sim.phase === 'paused') {
      sim.phase = 'playing';
      clearInputs();
      document.body.dataset.state = 'playing';
      setPhase('playing');
      canvasRef.current?.focus();
    }
  }, [clearInputs]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      audioRef.current.setMuted(next);
      return next;
    });
  }, []);

  // Keyboard & blur listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const sim = simRef.current;

      if (e.code === 'KeyM' && !e.repeat) {
        toggleMute();
        return;
      }

      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
        if (sim.phase === 'playing' || sim.phase === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (e.code === 'KeyR' && !e.repeat) {
        if (sim.phase === 'playing' || sim.phase === 'paused' || sim.phase === 'gameover') {
          e.preventDefault();
          startRace();
        }
        return;
      }

      if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
        if (sim.phase === 'title' || sim.phase === 'gameover') {
          e.preventDefault();
          startRace();
          return;
        }
      }

      if (
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)
      ) {
        e.preventDefault();
      }

      keysHeldRef.current.add(e.code);
      syncInputFromKeys();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
      syncInputFromKeys();
    };

    const onBlur = () => {
      clearInputs();
    };

    const onVisibility = () => {
      if (document.hidden) {
        clearInputs();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [clearInputs, startRace, syncInputFromKeys, toggleMute, togglePause]);

  // Isolated 60fps Canvas Loop (mounts once)
  useEffect(() => {
    const container = mountRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let cssWidth = container.clientWidth || window.innerWidth;
    let cssHeight = container.clientHeight || window.innerHeight;

    const resize = () => {
      cssWidth = container.clientWidth || window.innerWidth;
      cssHeight = container.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(cssWidth * dpr));
      canvas.height = Math.max(1, Math.floor(cssHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let exhaustAccum = 0;
    let lastReportedScore = -1;
    let lastReportedArmor = -1;
    let lastReportedBest = -1;
    let lastSpeedInt = -1;
    let lastNitroPct = -1;
    let lastBoosting = false;
    let lastPhase = simRef.current.phase;
    let needsFrozenRedraw = false;

    const resizeAndMark = () => {
      resize();
      needsFrozenRedraw = true;
    };
    ro.disconnect();
    const ro2 = new ResizeObserver(resizeAndMark);
    ro2.observe(container);

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const sim = simRef.current;
      const phaseChanged = sim.phase !== lastPhase;
      if (phaseChanged) {
        lastPhase = sim.phase;
        lastSpeedInt = -1;
        lastNitroPct = -1;
        needsFrozenRedraw = true;
      }

      if (sim.phase === 'paused' || sim.phase === 'gameover') {
        audioRef.current.updateEngine(sim.currentSpeedKmh, false, false);
        if (needsFrozenRedraw) {
          needsFrozenRedraw = false;
          renderGame(ctx, cssWidth, cssHeight, sim, fxRef.current, now);
        }
        rafId = requestAnimationFrame(tick);
        return;
      }

      const fx = fxRef.current;
      const events = stepSimulation(sim, dt, inputRef.current);

      // Process simulation events for audio + particles
      for (const ev of events) {
        if (ev.type === 'score') {
          audioRef.current.playScore(sim.player.isBoosting);
          fx.spawnCallout(ev.x, ev.y, `+${ev.points ?? 10}`, '#F4EFE6');
        } else if (ev.type === 'nearMiss') {
          audioRef.current.playNearMiss();
          fx.spawnCallout(ev.x, ev.y, `NEAR MISS +${ev.points ?? 15}`, '#F59E0B');
        } else if (ev.type === 'telegraph') {
          audioRef.current.playTelegraph();
        } else if (ev.type === 'boostStart') {
          audioRef.current.playBoostStart();
        } else if (ev.type === 'hit') {
          audioRef.current.playHit();
          fx.spawnBurst(
            ev.x,
            ev.y,
            24,
            ['#FDBA74', '#FF5A1F', '#F4EFE6', '#F59E0B'],
            [2.0, 7.5],
            [0.06, 0.14],
            [0.24, 0.52]
          );
        } else if (ev.type === 'gameOver') {
          audioRef.current.playGameOver();
          const finalSnap = buildRunSnapshot(sim);
          writeBestScore(finalSnap.bestScore);
          setSnapshot(finalSnap);
          setBestScore(finalSnap.bestScore);
          setPhase('gameover');
          document.body.dataset.state = 'gameover';
          needsFrozenRedraw = true;
        }
      }

      // Continuous exhaust particles
      if (sim.phase === 'playing' && !sim.pendingGameOver) {
        exhaustAccum += dt;
        const rate = sim.player.isBoosting ? 0.025 : 0.07;
        if (exhaustAccum >= rate) {
          exhaustAccum = 0;
          fx.spawnExhaust(sim.player.x - 0.18, sim.player.y - 0.88, sim.player.isBoosting);
          fx.spawnExhaust(sim.player.x + 0.18, sim.player.y - 0.88, sim.player.isBoosting);
        }
      }

      fx.update(dt);
      audioRef.current.updateEngine(
        sim.currentSpeedKmh,
        sim.player.isBoosting,
        sim.phase === 'playing' && !sim.pendingGameOver
      );

      // Update high-frequency DOM meters only when values change
      const speedInt = Math.round(sim.currentSpeedKmh);
      if (speedTextRef.current && speedInt !== lastSpeedInt) {
        lastSpeedInt = speedInt;
        speedTextRef.current.textContent = String(speedInt);
      }

      const nitroPct = Math.round((sim.player.nitro / sim.player.maxNitro) * 200);
      if (
        nitroBarRef.current &&
        (nitroPct !== lastNitroPct || sim.player.isBoosting !== lastBoosting)
      ) {
        lastNitroPct = nitroPct;
        lastBoosting = sim.player.isBoosting;
        const ratio = Math.max(0, Math.min(1, nitroPct / 200));
        nitroBarRef.current.style.transform = `scaleX(${ratio.toFixed(3)})`;
        nitroBarRef.current.style.backgroundColor = sim.player.isBoosting
          ? '#FF5A1F'
          : '#F59E0B';
      }

      // Sync discrete React HUD counters only when they actually change
      if (sim.score !== lastReportedScore) {
        lastReportedScore = sim.score;
        setScore(sim.score);
      }
      if (sim.player.armor !== lastReportedArmor) {
        lastReportedArmor = sim.player.armor;
        setArmor(sim.player.armor);
      }
      if (sim.bestScore !== lastReportedBest) {
        lastReportedBest = sim.bestScore;
        setBestScore(sim.bestScore);
        writeBestScore(sim.bestScore);
      }

      renderGame(ctx, cssWidth, cssHeight, sim, fx, now);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro2.disconnect();
      audioRef.current.updateEngine(115, false, false);
    };
  }, []);

  // Pointer / Touch drag steering directly on the canvas (matching RacingGame.cs touch input)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (simRef.current.phase !== 'playing') return;
    audioRef.current.unlock();
    const rect = e.currentTarget.getBoundingClientRect();
    inputRef.current.pointerActive = true;
    inputRef.current.pointerWorldX = screenToWorldX(e.clientX, rect);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!inputRef.current.pointerActive || simRef.current.phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    inputRef.current.pointerWorldX = screenToWorldX(e.clientX, rect);
  };

  const handlePointerUp = () => {
    inputRef.current.pointerActive = false;
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#12151B]">
      {/* Isolated Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block h-full w-full outline-none"
        />
      </div>

      {/* Playing HUD */}
      {phase === 'playing' && (
        <GameHud
          score={score}
          bestScore={bestScore}
          armor={armor}
          maxArmor={simRef.current.player.maxArmor}
          muted={muted}
          speedTextRef={speedTextRef}
          nitroBarRef={nitroBarRef}
          onToggleMute={toggleMute}
          onTogglePause={togglePause}
          onRestart={startRace}
          onBoostTouchStart={() => {
            audioRef.current.unlock();
            inputRef.current.boost = true;
          }}
          onBoostTouchEnd={() => {
            inputRef.current.boost = false;
          }}
        />
      )}

      {/* Title, Pause, and Game Over Overlays */}
      <GameOverlays
        phase={phase}
        bestScore={bestScore}
        currentScore={score}
        currentSpeedKmh={simRef.current.currentSpeedKmh}
        currentArmor={armor}
        maxArmor={simRef.current.player.maxArmor}
        snapshot={snapshot}
        onStart={startRace}
        onResume={togglePause}
        onRestart={startRace}
        onReturnTitle={returnToTitle}
      />

      <OfflineIndicator />
    </main>
  );
}
