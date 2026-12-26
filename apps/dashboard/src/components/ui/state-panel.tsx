import { Bank, Hourglass, LockSimple, MagnifyingGlass, Receipt, ShoppingBag, WarningCircle, WifiSlash } from '@phosphor-icons/react/dist/ssr';
import type { Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

const kinds = {
  cart: { icon: ShoppingBag, color: 'text-muted' },
  orders: { icon: Receipt, color: 'text-muted' },
  search: { icon: MagnifyingGlass, color: 'text-muted' },
  error: { icon: WarningCircle, color: 'text-danger' },
  offline: { icon: WifiSlash, color: 'text-warning' },
  denied: { icon: LockSimple, color: 'text-muted' },
  /** The payouts' empty state (73 «لا توجد دفعات بعد»). */
  payouts: { icon: Bank, color: 'text-muted' },
  soon: { icon: Hourglass, color: 'text-info' },
} satisfies Record<string, { icon: Icon; color: string }>;

export type StatePanelKind = keyof typeof kinds;

export function StatePanel({
  kind,
  title,
  body,
  action,
  className,
}: {
  kind: StatePanelKind;
  title: string;
  body: string;
  action?: React.ReactNode;
  className?: string;
}) {
  const { icon: IconCmp, color } = kinds[kind];
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={cn('flex w-[360px] max-w-full flex-col items-center gap-s12 p-s24 text-center', className)}
    >
      <IconCmp size={28} className={color} aria-hidden />
      <p className="text-h2 text-ink">{title}</p>
      <p className="text-body-m text-ink-2">{body}</p>
      {action ? <div className="mt-s4">{action}</div> : null}
    </div>
  );
}
