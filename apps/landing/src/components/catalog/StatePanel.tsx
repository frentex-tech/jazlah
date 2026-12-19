import { BasketIcon, WarningCircleIcon } from '@jazlah/icons';
import { EmptyState, ErrorState } from '@jazlah/ui';
import type { ReactNode } from 'react';

export function StatePanel({ title, body, alert = false, page = false, children }: { title: string; body: string; alert?: boolean; page?: boolean; children?: ReactNode }) {
  const State = alert ? ErrorState : EmptyState;
  const Icon = alert ? WarningCircleIcon : BasketIcon;
  return <div className="py-s40"><State heading={page ? 'h1' : 'h2'} title={title} description={body} icon={<Icon size={40}/>} action={children}/></div>;
}

export const BUTTON = 'inline-block rounded-control bg-primary px-s24 py-s10 font-medium text-white hover:bg-primary-hover active:bg-primary-pressed';
export const BUTTON_QUIET = 'inline-block rounded-control border border-primary px-s28 py-s12 font-medium text-ink hover:bg-primary hover:text-white';
