'use client';

import { Funnel, MagnifyingGlass, X } from '@phosphor-icons/react';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './button';

// Figma DS «Filters bar» (16:1645): search, filters, «clear all»; applied filters as chips (state=active).
export function FiltersBar({
  search = '',
  onSearch,
  searchLabel = '',
  searchPlaceholder,
  searchWidth,
  clearLabel,
  children,
  applied = [],
}: {
  /** Leave out `onSearch` for a list the API cannot search: no search field. */
  search?: string;
  onSearch?: (v: string) => void;
  searchLabel?: string;
  /** A shorter text in the field when the label does not fit it; the label stays the accessible name. */
  searchPlaceholder?: string;
  /** A wider field (px) where the bar has room, so the whole hint shows; 200 by default. */
  searchWidth?: number;
  clearLabel: string;
  children?: React.ReactNode;
  applied?: { key: string; label: string; onRemove: () => void }[];
}) {
  const active = applied.length > 0 || search !== '';
  const t = useTranslations('table');
  // Below 768px the filters fold behind «فلترة», so the list starts right under the search.
  const [open, setOpen] = useState(false);
  const filtersId = useId();
  return (
    <div className="flex w-full flex-col gap-s12 rounded-md border border-line bg-paper p-s16">
      <div className="flex flex-wrap items-center gap-s12">
        {onSearch && (
          <label style={searchWidth ? { width: searchWidth } : undefined} className="flex h-11 w-[200px] items-center gap-s8 rounded-sm border border-line bg-sand/60 px-s12 transition-colors duration-150 focus-within:border-ember focus-within:bg-paper max-md:min-w-0 max-md:flex-1">
            <MagnifyingGlass size={18} className="shrink-0 text-ink-2" aria-hidden />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder={searchPlaceholder ?? searchLabel}
              aria-label={searchLabel}
              className="min-w-0 flex-1 bg-transparent text-body-m text-ink outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:appearance-none"
            />
            {/* The DS «x» instead of the browser's own search clear button. */}
            {search !== '' && (
              <button type="button" onClick={() => onSearch('')} aria-label={`${clearLabel}: ${searchLabel}`} className="-me-s12 flex size-11 shrink-0 items-center justify-center text-ink-2">
                <X size={16} aria-hidden />
              </button>
            )}
          </label>
        )}
        {children && (
          <Button variant="secondary" size="S" className="h-11 md:hidden" aria-expanded={open} aria-controls={filtersId} onClick={() => setOpen(!open)}>
            <Funnel size={18} aria-hidden />
            {t('filters')}
            {applied.length > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-sm bg-ember px-1 text-caption tabular-nums text-paper">{applied.length}</span>}
          </Button>
        )}
        <div id={filtersId} className={cn('md:contents', open ? 'max-md:flex max-md:w-full max-md:flex-wrap max-md:gap-s12' : 'max-md:hidden')}>{children}</div>
        <span className="flex-1 max-md:hidden" />
        <Button
          variant="ghost"
          size="S"
          className={cn('min-h-11', !open && 'max-md:hidden')}
          disabled={!active}
          onClick={() => {
            onSearch?.('');
            applied.forEach((a) => a.onRemove());
          }}
        >
          {clearLabel}
        </Button>
      </div>
      {applied.length > 0 && (
        <div className="flex flex-wrap items-center gap-s8">
          {applied.map((a) => (
            <span key={a.key} className="flex min-h-11 max-w-full items-center gap-s4 [overflow-wrap:anywhere] rounded-sm border border-line bg-sand px-s12 text-label-m text-ink">
              {a.label}
              <button type="button" onClick={a.onRemove} aria-label={`${clearLabel}: ${a.label}`} className="-me-s12 flex size-11 shrink-0 items-center justify-center text-ink-2 transition-colors duration-150 hover:text-ink">
                <X size={14} aria-hidden />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
