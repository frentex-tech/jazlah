import { cn } from '@/lib/utils';

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <span aria-hidden style={style} className={cn('block h-3 animate-pulse rounded-sm bg-sand', className)} />;
}
