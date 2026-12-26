/** One label/value row of a feed detail card's `<dl>`. */
export function Kv({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-s12">
      <dt className="shrink-0 text-body-m text-ink-2">{k}</dt>
      <dd className="flex min-w-0 flex-wrap items-center justify-end gap-s4 text-end text-label-m text-ink [overflow-wrap:anywhere]">{v}</dd>
    </div>
  );
}
