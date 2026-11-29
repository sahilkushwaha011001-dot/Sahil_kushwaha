import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="pointer-events-auto inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#F4EFE6]/20 bg-[#181C24]/92 px-5 py-2 text-xs font-semibold tracking-wide text-[#F4EFE6] transition-colors hover:border-[#FF5A1F]/60 hover:bg-[#222834] focus-visible:outline-2 focus-visible:outline-[#FF5A1F]"
      >
        <svg
          className="h-4 w-4 text-[#FF5A1F]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 16v1a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-1" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="pointer-events-auto inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#F4EFE6]/20 bg-[#181C24]/92 px-5 py-2 text-xs font-semibold tracking-wide text-[#F4EFE6] transition-colors hover:border-[#FF5A1F]/60 hover:bg-[#222834]"
        >
          Install on iOS
        </button>

        {showIOSGuide && (
          <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D12]/80 p-4">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ios-install-title"
              className="w-full max-w-sm rounded-xl border border-[#F4EFE6]/16 bg-[#141820] p-6 text-left shadow-2xl"
            >
              <h3
                id="ios-install-title"
                className="font-display text-2xl font-bold text-[#F4EFE6]"
              >
                Install Apex Lane
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-lg bg-[#FF5A1F] py-2 text-sm font-bold text-[#0B0D12] hover:bg-[#FF6E38]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
