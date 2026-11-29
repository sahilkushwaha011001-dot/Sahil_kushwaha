import React from 'react';
import type { GamePhase, RunSnapshot } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface GameOverlaysProps {
  phase: GamePhase;
  bestScore: number;
  currentScore: number;
  currentSpeedKmh: number;
  currentArmor: number;
  maxArmor: number;
  snapshot: RunSnapshot | null;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const GameOverlays: React.FC<GameOverlaysProps> = ({
  phase,
  bestScore,
  currentScore,
  currentSpeedKmh,
  currentArmor,
  maxArmor,
  snapshot,
  onStart,
  onResume,
  onRestart,
  onReturnTitle,
}) => {
  if (phase === 'playing') return null;

  if (phase === 'title') {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-6 py-8 sm:px-10 sm:py-10">
        {/* Top Scrim for strong contrast over calm upper sky/road */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80"
          style={{
            background:
              'linear-gradient(180deg, rgba(14,17,24,0.92) 0%, rgba(14,17,24,0.68) 60%, rgba(14,17,24,0) 100%)',
          }}
        />

        {/* Upper Title Lockup + Primary CTA */}
        <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center pt-4 text-center sm:pt-8">
          {/* Bespoke SVG Title Emblem */}
          <svg
            viewBox="0 0 420 118"
            className="w-full max-w-[380px] sm:max-w-[430px]"
            role="img"
            aria-label="Apex Lane"
          >
            {/* Crest Chevron */}
            <path
              d="M210 6L238 24H223L210 15L197 24H182L210 6Z"
              fill="#FF5A1F"
            />
            <path
              d="M210 18L228 30H217L210 25L203 30H192L210 18Z"
              fill="#F59E0B"
            />
            {/* Display Wordmark */}
            <text
              x="210"
              y="84"
              textAnchor="middle"
              fill="#F4EFE6"
              stroke="#0B0D12"
              strokeWidth="6"
              paintOrder="stroke fill"
              fontFamily="'Barlow Condensed', system-ui, sans-serif"
              fontWeight="800"
              fontStyle="italic"
              fontSize="66"
              letterSpacing="4"
            >
              APEX LANE
            </text>
            {/* Accent Rule */}
            <rect x="112" y="98" width="196" height="4" rx="2" fill="#FF5A1F" />
          </svg>

          <div className="mt-7 flex flex-col items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="pointer-events-auto inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[#FF5A1F] px-9 py-3 text-base font-bold tracking-wide text-[#0B0D12] shadow-lg transition-transform duration-150 hover:bg-[#FF6E38] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4EFE6]"
            >
              Start Race
            </button>

            {bestScore > 0 && (
              <div className="font-mono-num text-sm font-semibold text-[#F59E0B]">
                Best Score · {bestScore}
              </div>
            )}

            <PWAInstallButton />
          </div>
        </div>

        {/* Bottom Safe Margin Scrim + Control Hint */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
          style={{
            background:
              'linear-gradient(0deg, rgba(14,17,24,0.94) 0%, rgba(14,17,24,0.68) 55%, rgba(14,17,24,0) 100%)',
          }}
        />
        <div
          className="relative z-10 mx-auto text-center text-xs sm:text-sm font-medium tracking-wide text-[#E6DFD3]"
          style={{ textShadow: '0 2px 6px rgba(0,0,0,0.95)' }}
        >
          A / D or ← / → Steer · Space Boost · Drag Touch · Esc Pause
        </div>
      </div>
    );
  }

  if (phase === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B0D12]/72 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
          className="w-full max-w-sm rounded-xl border border-[#F4EFE6]/16 bg-[#141820] p-6 shadow-2xl"
        >
          <h2
            id="pause-title"
            className="font-display text-3xl font-extrabold tracking-wide text-[#F4EFE6]"
          >
            Race Paused
          </h2>

          <div className="mt-4 grid grid-cols-3 gap-3 border-y border-[#F4EFE6]/10 py-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                Score
              </div>
              <div className="font-display font-mono-num mt-0.5 text-2xl font-bold text-[#F4EFE6]">
                {currentScore}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                Speed
              </div>
              <div className="font-display font-mono-num mt-0.5 text-2xl font-bold text-[#F4EFE6]">
                {currentSpeedKmh}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                Armor
              </div>
              <div className="font-display font-mono-num mt-0.5 text-2xl font-bold text-[#FF5A1F]">
                {currentArmor}/{maxArmor}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="min-h-[44px] w-full rounded-lg bg-[#FF5A1F] px-5 py-2.5 text-sm font-bold text-[#0B0D12] transition-colors hover:bg-[#FF6E38] focus-visible:outline-2 focus-visible:outline-[#F4EFE6]"
            >
              Resume
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="min-h-[44px] rounded-lg border border-[#F4EFE6]/18 bg-[#1D222D] px-4 py-2 text-sm font-semibold text-[#F4EFE6] transition-colors hover:bg-[#272E3C]"
              >
                Restart
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="min-h-[44px] rounded-lg border border-[#F4EFE6]/18 bg-[#1D222D] px-4 py-2 text-sm font-semibold text-[#CBD5E1] transition-colors hover:bg-[#272E3C] hover:text-[#F4EFE6]"
              >
                Title
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Game Over Modal
  const finalScore = snapshot?.score ?? currentScore;
  const finalBest = snapshot?.bestScore ?? bestScore;
  const carsPassed = snapshot?.carsPassed ?? 0;
  const topSpeed = snapshot?.topSpeedKmh ?? currentSpeedKmh;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B0D12]/76 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gameover-title"
        className="w-full max-w-md rounded-xl border border-[#F4EFE6]/16 bg-[#141820] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2
            id="gameover-title"
            className="font-display text-4xl font-extrabold tracking-wide text-[#F4EFE6]"
          >
            Game Over
          </h2>
          {finalScore > 0 && finalScore >= finalBest && (
            <span className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
              New Record
            </span>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#F4EFE6]/10 py-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Final Score
            </div>
            <div
              data-testid="gameover-score"
              className="font-display font-mono-num mt-0.5 text-3xl font-extrabold text-[#FF5A1F]"
            >
              {finalScore}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Best Score
            </div>
            <div className="font-display font-mono-num mt-0.5 text-3xl font-extrabold text-[#F59E0B]">
              {finalBest}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Cars Passed
            </div>
            <div className="font-display font-mono-num mt-0.5 text-2xl font-bold text-[#F4EFE6]">
              {carsPassed}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Top Speed
            </div>
            <div className="font-display font-mono-num mt-0.5 text-2xl font-bold text-[#F4EFE6]">
              {topSpeed} km/h
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="min-h-[46px] flex-1 rounded-lg bg-[#FF5A1F] px-6 py-2.5 text-sm font-bold text-[#0B0D12] transition-colors hover:bg-[#FF6E38] focus-visible:outline-2 focus-visible:outline-[#F4EFE6]"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="min-h-[46px] rounded-lg border border-[#F4EFE6]/18 bg-[#1D222D] px-5 py-2.5 text-sm font-semibold text-[#CBD5E1] transition-colors hover:bg-[#272E3C] hover:text-[#F4EFE6]"
          >
            Title
          </button>
        </div>
      </div>
    </div>
  );
};
