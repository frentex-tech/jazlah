import { cn } from '@/lib/utils';

export const tabBar = 'flex h-12 w-full gap-s4 overflow-x-auto border-b border-line';

export function tabClass(active: boolean) {
  return cn(
    'relative flex shrink-0 whitespace-nowrap items-center px-s16 text-label-m transition-colors duration-150 motion-reduce:transition-none',
    active ? 'border-b-2 border-ember text-ember' : 'border-b-2 border-transparent text-ink-2 hover:text-ink',
  );
}
