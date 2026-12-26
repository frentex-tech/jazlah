import { cn } from '@/lib/utils';

export const cardClass = (interactive = false) =>
  cn(
    'flex flex-col items-start gap-s8 rounded-md border border-line bg-paper p-s16',
    interactive &&
      'outline-none transition-colors duration-150 motion-reduce:transition-none hover:border-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember',
  );

export function CardText({ title, body }: { title: string; body: string }) {
  return (
    <>
      <span className="text-h3 text-ink">{title}</span>
      <span className="text-body-m text-ink-2">{body}</span>
    </>
  );
}
