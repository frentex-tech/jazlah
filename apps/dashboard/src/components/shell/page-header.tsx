// Page header: breadcrumb + display H1 on the start side, actions on the end side.
export function PageHeader({
  breadcrumb,
  title,
  actions,
}: {
  breadcrumb: string;
  title: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex w-full flex-wrap items-end justify-between gap-s16">
      <div className="flex min-w-0 flex-col gap-s4">
        <p className="text-body-m text-muted">{breadcrumb}</p>
        <h1 className="font-display text-h1 text-ink">{title}</h1>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-s12">{actions}</div> : null}
    </div>
  );
}
