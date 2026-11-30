// Figma DS «Page header» (16:1252): breadcrumb + H1 on the start side, actions on the end side, with or without actions
// (the order detail states 135:49759 … 135:50278 keep the titles at the start while there is no order).
export function PageHeader({ breadcrumb, title, actions }: { breadcrumb: string; title: string; actions?: React.ReactNode }) {
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-s16">
      <div className="flex min-w-0 flex-col gap-s4">
        <p className="text-body-m text-ink-2">{breadcrumb}</p>
        <h1 className="text-h1 text-ink">{title}</h1>
      </div>
      {actions ? <div className="flex flex-wrap items-start gap-s12">{actions}</div> : null}
    </div>
  );
}
