import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/**
 * Body of the loading frame (135:46807): four KPI cards, then a card of six skeleton
 * rows whose thumb and lines align, as drawn. Not async, so client pages show it too (order list and detail, 135:48111, 135:49759).
 */
export function PanelLoading() {
  const t = useTranslations('state');
  const card = 'rounded-md border border-line bg-paper';
  return (
    <div role="status" aria-label={t('loading')} className="flex w-full flex-col gap-s24">
      <div className="grid w-full grid-cols-2 gap-s12 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={cn(card, 'flex min-w-0 flex-col items-start gap-s12 p-s16')}>
            <Skeleton className="w-full max-w-[120px]" />
            <Skeleton className="h-7 w-20 rounded-sm" />
          </div>
        ))}
      </div>
      <div className={cn(card, 'flex w-full flex-col gap-s12 p-s16')}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-s12 py-s12">
            <Skeleton className="size-16 rounded-sm" />
            <div className="flex flex-col items-start gap-s8">
              <Skeleton className="w-40" />
              <Skeleton className="w-[110px]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
