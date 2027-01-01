import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function Button({ quiet, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { quiet?: boolean }) {
  const look = quiet
    ? 'border-bark/40 bg-transparent text-bark hover:bg-bark/10'
    : 'border-leaf-deep bg-leaf text-white hover:bg-leaf-deep';
  return <button type="button" className={`rounded-lg border-2 px-4 py-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${look} ${className}`} {...rest} />;
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`w-full max-w-md rounded-2xl border-4 border-bark bg-paper p-6 shadow-2xl ${className}`}>{children}</section>;
}

/** Dusk over the meadow, behind every screen that is not the match. */
export function Backdrop({ children }: { children: ReactNode }) {
  return (
    <main className="relative h-full overflow-y-auto bg-gradient-to-b from-[#31475c] via-[#a8896f] to-[#e8c088]">
      <svg aria-hidden viewBox="0 0 1200 400" preserveAspectRatio="none" className="pointer-events-none fixed inset-x-0 bottom-0 h-1/2 w-full">
        <path d="M0 190C200 90 380 130 600 190s420 20 600-60v270H0z" fill="#6d8a5b" />
        <path d="M0 260c260-90 440 10 680-20s340-70 520-10v170H0z" fill="#4c7048" />
        <path d="M0 330c220-50 420 20 640 0s380-50 560 0v70H0z" fill="#2f5038" />
      </svg>
      <div className="relative flex min-h-full flex-col items-center justify-center p-4">{children}</div>
    </main>
  );
}
