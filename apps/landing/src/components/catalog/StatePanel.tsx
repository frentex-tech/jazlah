import { LightMark } from '@/shared/icons';
import type { ReactNode } from 'react';

// An empty, error or not-found state: what happened, and what to do next.
// `page`: the state is the whole page, so its title is the page's one h1.
export function StatePanel({ title, body, alert = false, page = false, children }: { title: string; body: string; alert?: boolean; page?: boolean; children?: ReactNode }) {
  const Title = page ? 'h1' : 'h2';
  return (
    <div role={alert ? 'alert' : 'status'} className="mx-auto flex max-w-md flex-col items-center py-s64 text-center">
      <LightMark aria-hidden="true" width={120} height={56} className="h-s48 w-auto opacity-60" />
      <Title className="display mt-s24 text-web-2xl text-brand md:text-web-3xl">{title}</Title>
      <p className="mt-s12 text-ink-2">{body}</p>
      {children && <div className="mt-s28">{children}</div>}
    </div>
  );
}

export const BUTTON = 'inline-block rounded-pill bg-gold px-s28 py-s12 font-medium text-brand-deep hover:bg-gold-light';
export const BUTTON_QUIET = 'inline-block rounded-pill border border-brand px-s28 py-s12 font-medium text-brand hover:bg-brand hover:text-paper';
