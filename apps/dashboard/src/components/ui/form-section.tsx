import { cn } from '@/lib/utils';

/**
 * Form section: title and body in a 280px column on the start side, fields beside them from 1381px
 * (where 280 + 32 + 708 + 50 = 1070px fits beside the 260px side nav); stacked below so 342px two-column
 * grids never overflow at 1280 or 1366px.
 */
export function FormSection({
  title,
  body,
  invalid,
  children,
}: {
  title: string;
  body: string;
  invalid?: boolean;
  hug?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        'flex w-full max-w-[1100px] gap-s32 rounded-md border bg-paper p-s24 max-[1380px]:flex-col max-[1380px]:gap-s20 max-md:p-s16',
        invalid ? 'border-danger' : 'border-line',
      )}
    >
      <div className="flex w-[280px] shrink-0 flex-col gap-s8 max-[1380px]:w-auto">
        <h2 className="text-h2 text-ink">{title}</h2>
        <p className="text-body-m text-ink-2">{body}</p>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-s20">{children}</div>
    </section>
  );
}
