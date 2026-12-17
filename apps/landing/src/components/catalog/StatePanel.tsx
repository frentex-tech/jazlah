import { BasketIcon, WarningCircleIcon } from '@/shared/icons';
import { EmptyState, ErrorState } from '@/shared/ui';
import type { ReactNode } from 'react';

export function StatePanel({ title, body, alert = false, page = false, children }: { title: string; body: string; alert?: boolean; page?: boolean; children?: ReactNode }) {
  const State = alert ? ErrorState : EmptyState;
  const Icon = alert ? WarningCircleIcon : BasketIcon;
  return <div className="py-s40"><State heading={page ? 'h1' : 'h2'} title={title} description={body} icon={<Icon size={40}/>} action={children}/></div>;
}

export const BUTTON = 'inline-block rounded-pill bg-gold px-s28 py-s12 font-medium text-brand-deep hover:bg-gold-light';
export const BUTTON_QUIET = 'inline-block rounded-pill border border-brand px-s28 py-s12 font-medium text-brand hover:bg-brand hover:text-paper';
