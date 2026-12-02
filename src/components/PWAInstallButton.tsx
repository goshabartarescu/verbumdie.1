import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'light' | 'dark' }> = ({
  variant = 'light',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClass =
    variant === 'dark'
      ? 'inline-flex items-center gap-2 rounded-xl border border-sakura-200/35 bg-forest-800/80 px-4 py-2.5 text-sm font-medium text-beige-50 hover:bg-forest-700 transition-colors min-h-[44px] whitespace-nowrap shrink-0'
      : 'inline-flex items-center gap-2 rounded-xl border border-beige-300 bg-white px-4 py-2.5 text-sm font-medium text-forest-900 hover:bg-beige-200/60 transition-colors min-h-[44px] whitespace-nowrap shrink-0';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={buttonClass}>
        <Download className="h-4 w-4 text-sakura-400" aria-hidden="true" />
        <span>Install iOS / Web App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowIOSGuide(true)}
        className={buttonClass}
      >
        <Share className="h-4 w-4 text-sakura-400" aria-hidden="true" />
        <span>{isIOS ? 'Add to iPhone Home Screen' : 'iPhone Install Guide'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-forest-950/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-beige-300 bg-beige-50 p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-forest-600">iOS Home Screen</p>
                <h3
                  id="ios-install-title"
                  className="font-display text-2xl font-semibold text-forest-900 mt-0.5"
                >
                  Install VerbumDie on iPhone
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install guide"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-beige-300 text-forest-700 hover:bg-beige-200 transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="mt-5 space-y-3 text-sm text-forest-800 leading-relaxed">
              <li className="rounded-2xl border border-beige-200 bg-white px-4 py-3">
                <span className="font-semibold text-forest-900">1. Tap Share in Safari.</span>{' '}
                Select the square-and-arrow Share icon in your iPhone toolbar.
              </li>
              <li className="rounded-2xl border border-beige-200 bg-white px-4 py-3">
                <span className="font-semibold text-forest-900">2. Choose Add to Home Screen.</span>{' '}
                VerbumDie launches full-screen with your offline multi-language database cached locally.
              </li>
              <li className="rounded-2xl border border-beige-200 bg-white px-4 py-3">
                <span className="font-semibold text-forest-900">3. Enable Widget Pop-ups.</span>{' '}
                Open the Widgets tab to customize your word pop-up cards and reminder cadence.
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-forest-900 px-4 py-2.5 text-sm font-medium text-beige-50 hover:bg-forest-800 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};
