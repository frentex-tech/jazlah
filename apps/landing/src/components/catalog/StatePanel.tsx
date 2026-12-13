import type { ReactNode } from 'react';

// An empty, error or not-found state: what happened, and what to do next.
export function StatePanel({ title, body, alert = false, children }: { title: string; body: string; alert?: boolean; children?: ReactNode }) {
  return (
    <div role={alert ? 'alert' : 'status'} className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <img src="/images/mark-jazla-on-light.svg" alt="" aria-hidden="true" width={120} height={56} className="h-12 w-auto opacity-60" />
      <h2 className="display mt-6 text-2xl text-brand md:text-3xl">{title}</h2>
      <p className="mt-3 text-ink-2">{body}</p>
      {children && <div className="mt-7">{children}</div>}
    </div>
  );
}

export const BUTTON = 'inline-block rounded-pill bg-gold px-7 py-3 font-medium text-brand-deep hover:bg-gold-light';
export const BUTTON_QUIET = 'inline-block rounded-pill border border-brand px-7 py-3 font-medium text-brand hover:bg-brand hover:text-paper';
