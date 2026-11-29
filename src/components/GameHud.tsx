import React from 'react';

interface GameHudProps {
  score: number;
  bestScore: number;
  armor: number;
  maxArmor: number;
  muted: boolean;
  speedTextRef: React.RefObject<HTMLSpanElement | null>;
  nitroBarRef: React.RefObject<HTMLDivElement | null>;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onBoostTouchStart: () => void;
  onBoostTouchEnd: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  score,
  bestScore,
  armor,
  maxArmor,
  muted,
  speedTextRef,
  nitroBarRef,
  onToggleMute,
  onTogglePause,
  onRestart,
  onBoostTouchStart,
  onBoostTouchEnd,
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Row: Score Cluster (left) + Utility Icons (right) */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-baseline gap-5">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D6CFC2]">
              Score
            </div>
            <div
              data-testid="hud-score"
              className="font-display tabular-nums hud-text-stroke text-4xl sm:text-5xl font-extrabold leading-none text-[#F4EFE6]"
            >
              {Math.round(score)}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#94A3B8]">
              Best
            </div>
            <div className="font-display tabular-nums hud-text-stroke text-2xl sm:text-3xl font-bold leading-none text-[#F59E0B]">
              {Math.round(bestScore)}
            </div>
          </div>
        </div>

        {/* Top-Right Utility Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute (M)' : 'Mute (M)'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#F4EFE6]/15 bg-[#12151B]/85 text-[#F4EFE6] transition-colors hover:border-[#FF5A1F]/60 hover:bg-[#1E232D] focus-visible:outline-2 focus-visible:outline-[#FF5A1F]"
          >
            {muted ? (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Restart race"
            title="Restart (R)"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#F4EFE6]/15 bg-[#12151B]/85 text-[#F4EFE6] transition-colors hover:border-[#FF5A1F]/60 hover:bg-[#1E232D] focus-visible:outline-2 focus-visible:outline-[#FF5A1F]"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause game"
            title="Pause (Esc or P)"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#F4EFE6]/15 bg-[#12151B]/85 text-[#F4EFE6] transition-colors hover:border-[#FF5A1F]/60 hover:bg-[#1E232D] focus-visible:outline-2 focus-visible:outline-[#FF5A1F]"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          </button>
        </div>
      </div>

      {/* Bottom Row: Armor + Speed + Nitro (left) and Touch Boost Trigger (right on mobile) */}
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-2.5 rounded-lg border border-[#F4EFE6]/12 bg-[#12151B]/82 px-3.5 py-2.5">
          {/* Armor Sockets */}
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#CBD5E1]">
              Armor
            </span>
            <div className="flex items-center gap-1.5" aria-label={`Armor ${armor} of ${maxArmor}`}>
              {Array.from({ length: maxArmor }).map((_, idx) => {
                const filled = idx < armor;
                return (
                  <svg
                    key={idx}
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 2L4 5.5v5.8c0 5.1 3.4 9.7 8 10.9 4.6-1.2 8-5.8 8-10.9V5.5L12 2z"
                      fill={filled ? '#FF5A1F' : 'rgba(30, 35, 45, 0.9)'}
                      stroke="#0B0D12"
                      strokeWidth="1.8"
                    />
                    {filled && (
                      <path
                        d="M12 4.2L6.5 6.6v4.6c0 3.7 2.3 7.1 5.5 8.2V4.2z"
                        fill="#FDBA74"
                        opacity="0.45"
                      />
                    )}
                  </svg>
                );
              })}
            </div>
          </div>

          {/* Speed & Nitro */}
          <div className="flex items-center gap-4">
            <div className="flex items-baseline gap-1.5">
              <span
                ref={speedTextRef}
                className="font-display font-mono-num text-2xl font-extrabold leading-none text-[#F4EFE6]"
              >
                120
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                km/h
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-[#CBD5E1]">
                <span>Nitro</span>
              </div>
              <div className="h-2 w-24 overflow-hidden rounded-sm bg-[#0B0D12] ring-1 ring-[#F4EFE6]/15">
                <div
                  ref={nitroBarRef}
                  className="h-full w-full origin-left bg-[#F59E0B] transition-none"
                  style={{ transform: 'scaleX(1)' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Touch-friendly Boost button for mobile viewports */}
        <button
          type="button"
          tabIndex={-1}
          aria-label="Hold to boost"
          onPointerDown={(e) => {
            e.stopPropagation();
            onBoostTouchStart();
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            onBoostTouchEnd();
          }}
          onPointerCancel={onBoostTouchEnd}
          onPointerLeave={onBoostTouchEnd}
          className="pointer-events-auto flex h-12 items-center gap-2 rounded-lg border border-[#FF5A1F]/40 bg-[#12151B]/85 px-4 text-xs font-bold uppercase tracking-wider text-[#F4EFE6] active:scale-95 sm:hidden"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#FF5A1F]" fill="currentColor">
            <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
          </svg>
          Boost
        </button>
      </div>
    </div>
  );
};
