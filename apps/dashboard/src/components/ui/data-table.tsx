'use client';

import { CaretLeft, CaretRight, CaretUpDown, DotsThree } from '@phosphor-icons/react';
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { Skeleton } from './skeleton';
import { StatePanel } from './state-panel';

// Below 1024px (phones and tablets: the fixed Figma column widths don't fit) each row is a card. Cells stack, each with
// its column title from `data-label` (CSS only, so the DOM and the table semantics stay the same); the actions cell sits
// at the card's top end. Shared with the tables built by hand (the categories).
export const mobileCard = 'max-lg:relative max-lg:h-auto max-lg:flex-col max-lg:items-stretch max-lg:gap-s4 max-lg:px-s16 max-lg:py-s12';
export const mobileCardCell =
  "max-lg:!w-auto max-lg:h-auto max-lg:min-h-6 max-lg:gap-s12 max-lg:px-0 max-lg:data-[label]:justify-between max-lg:data-[label]:before:shrink-0 max-lg:data-[label]:before:text-label-m max-lg:data-[label]:before:text-ink-2 max-lg:data-[label]:before:content-[attr(data-label)]";

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    /** Fixed column width in px, as in the Figma table. */
    width?: number;
    /** Skeleton bar width in px for the loading state. */
    skeleton?: number;
  }
}

export type TableStatus = 'ready' | 'loading' | 'error';

type Props<T> = {
  columns: ColumnDef<T, unknown>[];
  data: T[];
  status: TableStatus;
  /** Keyset paging (docs/frontend/conventions.md): the caller keeps the cursors; no page numbers, no total. */
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  /** Accessible name of the table, e.g. the page title. */
  label: string;
  /** Skeleton rows while loading (the page size). */
  loadingRows?: number;
  sorting?: SortingState;
  onSortingChange?: (s: SortingState) => void;
  columnVisibility?: VisibilityState;
  onRetry?: () => void;
  /** Shown when there are no rows. Defaults to the «orders» empty panel. */
  empty?: React.ReactNode;
  /** Row actions menu trigger (the ⋯ cell). Omit to hide the column. A link here, as in a cell, is a RowLink (#620). */
  rowActions?: (row: T) => React.ReactNode;
  /** Page tables of the Sprint 2 frames (131:16744): 64px rows, 24px side padding. */
  tall?: boolean;
  /** The orders frames (135:47501): 56px rows with the 24px side padding of `tall`. */
  inset?: boolean;
  /** Compact mobile rows retain desktop column order in the accessibility tree. */
  mobileLabels?: string[];
  mobileCells?: Record<string, string>;
  /** Extra classes for a row, e.g. the highlight of a row that just arrived. */
  rowClassName?: (row: T) => string | undefined;
  /** Opens something when a click lands on the row but not on one of its interactive cells (a link, a
   *  button, an input). Those cells keep their own behaviour; the row stays out of the tab order, so the
   *  keyboard path is the row's own link. Omit to keep rows inert. */
  onRowClick?: (row: T) => void;
};

// Figma DS «Data table» (16:1564): states default, loading, empty, error. Paging, sorting and filters are the caller's.
export function DataTable<T>({
  columns, data, status, label, hasPrev, hasNext, onPrev, onNext, loadingRows = 10, sorting = [], onSortingChange, columnVisibility, onRetry, empty, rowActions, tall, inset, mobileLabels, mobileCells, rowClassName, onRowClick,
}: Props<T>) {
  const t = useTranslations();
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    state: { sorting, columnVisibility },
    onSortingChange: (updater) => onSortingChange?.(typeof updater === 'function' ? updater(sorting) : updater),
  });

  const leafColumns = table.getVisibleLeafColumns();
  // Fixed Figma widths; the first (name) column takes the spare width, as the Figma rows do (131:16744).
  const width = (i: number, w?: number) => ({ width: w, flexGrow: i === 0 ? 1 : 0 });
  const cell = 'flex shrink-0 items-center px-s8';
  const row = cn('flex items-center', tall || inset ? 'px-s24' : 'px-s32');
  const rowH = tall ? 'h-16' : 'h-14';
  const titleOf = (c: { columnDef: ColumnDef<T, unknown> }) => (typeof c.columnDef.header === 'string' ? c.columnDef.header : undefined);

  return (
    <div className="w-full overflow-hidden rounded-md border border-line bg-paper" aria-busy={status === 'loading'}>
      {/* P4U-1: the fixed widths can pass the card (1024 with the nav): the rows scroll sideways inside the rounded card,
          and the table takes their full width so the header and the row lines reach the last column. `relative` keeps
          absolutely placed bits of a cell (a switch's hidden input) inside the scroll, not widening the page. */}
      <div className="relative overflow-x-auto">
        <div role="table" aria-label={label} className="tabular-nums lg:w-max lg:min-w-full">
          <div role="row" className={cn(row, 'h-11 border-b border-line bg-sand max-lg:hidden')}>
            {table.getHeaderGroups()[0]!.headers.map((h, i) => {
              const sortable = h.column.getCanSort() && !!onSortingChange;
              const dir = h.column.getIsSorted();
              return (
                <div
                  key={h.id}
                  role="columnheader"
                  aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : undefined}
                  className={cn(cell, 'h-11 text-label-m text-ink-2')}
                  style={width(i, h.column.columnDef.meta?.width)}
                >
                  {sortable ? (
                    <button type="button" onClick={h.column.getToggleSortingHandler()} className="flex items-center gap-s4 transition-colors duration-150 hover:text-ink">
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      <CaretUpDown size={14} className="text-muted" aria-hidden />
                    </button>
                  ) : (
                    flexRender(h.column.columnDef.header, h.getContext())
                  )}
                </div>
              );
            })}
            {rowActions && <div role="columnheader" aria-label={t('table.actions')} className={cn(cell, 'w-[52px]')} />}
          </div>

          {status === 'loading' &&
            Array.from({ length: loadingRows }, (_, i) => (
              <div key={i} role="row" className={cn(row, rowH, mobileCard, 'border-b border-line')}>
                {leafColumns.map((c, j) => (
                  <div key={c.id} role="cell" className={cn(cell, mobileCardCell)} style={width(j, c.columnDef.meta?.width)}>
                    <Skeleton style={{ width: c.columnDef.meta?.skeleton ?? 90 }} />
                  </div>
                ))}
                {rowActions && <div role="cell" className={cn(cell, 'w-[52px]')} />}
              </div>
            ))}

          {status === 'ready' &&
            table.getRowModel().rows.map((r) => (
              <div
                key={r.id}
                role="row"
                className={cn(row, rowH, mobileCard, 'border-b border-line text-body-m text-ink transition-colors duration-150 motion-reduce:transition-none hover:bg-sand/50', mobileCells && 'max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-s16', rowClassName?.(r.original), onRowClick && 'cursor-pointer')}
                onClick={
                  onRowClick
                    ? (e) => {
                        // A click on an interactive cell belongs to that cell (the number link, the ⋯ menu);
                        // the row opens only when the click lands on the row itself or on a plain cell.
                        if ((e.target as HTMLElement).closest('a,button,input,select,textarea,label')) return;
                        onRowClick(r.original);
                      }
                    : undefined
                }
              >
                {r.getVisibleCells().map((c, j) => (
                  <div key={c.id} role="cell" data-label={j === 0 || (mobileCells && !mobileLabels?.includes(c.column.id)) ? undefined : titleOf(c.column)} className={cn(cell, rowH, mobileCardCell, j === 0 && cn('max-lg:font-bold', rowActions && 'max-lg:pe-[48px]'), mobileCells && 'max-lg:min-w-0 max-lg:empty:hidden max-lg:break-words max-lg:text-caption max-lg:text-ink-2', mobileCells?.[c.column.id])} style={width(j, c.column.columnDef.meta?.width)}>
                    {flexRender(c.column.columnDef.cell, c.getContext())}
                  </div>
                ))}
                {rowActions && (
                  <div role="cell" className={cn(cell, rowH, 'w-[52px] max-lg:absolute max-lg:end-s8 max-lg:top-s8 max-lg:h-10 max-lg:justify-center')}>
                    {rowActions(r.original)}
                  </div>
                )}
              </div>
            ))}
        </div>
      </div>

      {status === 'error' && (
        <div className="flex h-80 items-center justify-center">
          <StatePanel
            kind="error"
            title={t('state.error.title')}
            body={t('state.error.body')}
            action={onRetry && <Button onClick={onRetry}>{t('state.error.action')}</Button>}
          />
        </div>
      )}

      {status === 'ready' && data.length === 0 && (
        <div className="flex h-80 items-center justify-center">
          {empty ?? <StatePanel kind="orders" title={t('state.empty.title')} body={t('state.empty.body')} />}
        </div>
      )}

      {/* No footer under the loading skeleton (no loading frame draws one); an empty page keeps it when it has neighbours. */}
      {status === 'ready' && (data.length > 0 || hasPrev || hasNext) && (
        <nav className={cn('flex h-14 items-center justify-between max-lg:px-s16', tall || inset ? 'px-s24' : 'px-s32')} aria-label={t('table.paging')}>
          <p className="text-body-m text-ink-2">{t('table.showing', { count: data.length })}</p>
          <div className="flex items-center gap-s8">
            <PageButton label={t('table.prev')} disabled={!hasPrev} onClick={onPrev}>
              <CaretLeft size={18} className="rtl:-scale-x-100" aria-hidden />
            </PageButton>
            <PageButton label={t('table.next')} disabled={!hasNext} onClick={onNext}>
              <CaretRight size={18} className="rtl:-scale-x-100" aria-hidden />
            </PageButton>
          </div>
        </nav>
      )}
    </div>
  );
}

/** The ⋯ trigger used in the actions cell. */
export function RowActionsTrigger(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...props} className="-m-s8 flex size-11 shrink-0 items-center justify-center rounded-sm text-ink-2 transition-colors duration-150 hover:bg-sand hover:text-ink">
      <DotsThree size={22} aria-hidden />
    </button>
  );
}

// Disabled like the other DS controls: the line border stays, the icon turns muted-soft (no opacity fade).
function PageButton({ label, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex size-11 items-center justify-center rounded-sm border border-line bg-paper text-ink transition-colors duration-150 hover:border-ember/50 hover:bg-sand disabled:pointer-events-none disabled:text-muted-soft"
      {...props}
    >
      {children}
    </button>
  );
}
