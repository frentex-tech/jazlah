'use client';

import { CaretDown, Check, MagnifyingGlass } from '@phosphor-icons/react';
import * as Dialog from '@radix-ui/react-dialog';
import { useTranslations } from 'next-intl';
import { Children, isValidElement, useId, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { fieldClass } from './form-field';

type Option = { value: string; label: string; disabled: boolean };

const textOf = (n: React.ReactNode): string =>
  typeof n === 'string' || typeof n === 'number' ? String(n) : Array.isArray(n) ? n.map(textOf).join('') : isValidElement<{ children?: React.ReactNode }>(n) ? textOf(n.props.children) : '';

/** The `<option>` children, as the native select took them (fragments and arrays included). */
function optionsOf(children: React.ReactNode): Option[] {
  return Children.toArray(children).flatMap((c): Option[] => {
    if (!isValidElement<{ value?: string | number; disabled?: boolean; children?: React.ReactNode }>(c)) return [];
    if (c.type !== 'option') return optionsOf(c.props.children);
    return [{ value: String(c.props.value ?? textOf(c.props.children)), label: textOf(c.props.children), disabled: !!c.props.disabled }];
  });
}

/** Longer lists get a search field. */
const SEARCH_FROM = 8;

type Props = {
  id?: string;
  value: string;
  /** The native select's shape, so callers keep `e.target.value`. */
  onChange?: (e: { target: { value: string } }) => void;
  disabled?: boolean;
  className?: string;
  /** The 52px form field look (fieldClass) instead of the 44px filter one. */
  field?: boolean;
  invalid?: boolean;
  /** Search on the server: the field always shows, each change is sent here and the options are taken as they come. */
  onSearch?: (query: string) => void;
  'aria-label'?: string;
  'aria-describedby'?: string;
  children: React.ReactNode;
};

/**
 * Figma DS «Select» (16:584): default, filled (ink-2 border), open (ember 2px), disabled. Takes `<option>` children like
 * the native select it replaced. The list opens under the field from 640px and as a bottom sheet below; a Radix dialog
 * so it also works inside other dialogs (focus, outside clicks, Escape).
 */
export function Select({ id, value, onChange, disabled, className, field, invalid, onSearch, children, ...aria }: Props) {
  const t = useTranslations('select');
  const options = optionsOf(children);
  const selected = options.find((o) => o.value === value) ?? options[0];
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState<React.CSSProperties>({});
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();
  const searchable = !!onSearch || options.length > SEARCH_FROM;
  const shown = query && !onSearch ? options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase())) : options;

  function show() {
    const r = trigger.current!.getBoundingClientRect();
    const below = window.innerHeight - r.bottom - 8;
    const up = below < 240 && r.top > below;
    setPlace({ left: r.left, width: Math.max(r.width, 200), maxHeight: Math.min(320, (up ? r.top : below) - 8), ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }) });
    setTitle(aria['aria-label'] ?? (id && document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent) ?? '');
    setQuery('');
    onSearch?.('');
    setActive(Math.max(0, options.indexOf(selected!)));
    setOpen(true);
  }
  function choose(o: Option | undefined) {
    if (!o || o.disabled) return;
    setOpen(false);
    if (o.value !== value) onChange?.({ target: { value: o.value } });
  }
  function move(e: React.KeyboardEvent) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      setActive((a) => Math.min(shown.length - 1, Math.max(0, a + step)));
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      setActive(e.key === 'Home' ? 0 : shown.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(shown[active]);
    }
  }
  useLayoutEffect(() => {
    if (open) list.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const activeId = shown[active] ? `${listId}-${active}` : undefined;
  return (
    <Dialog.Root open={open} onOpenChange={(o) => (o ? show() : setOpen(false))}>
      <Dialog.Trigger asChild>
        <button
          ref={trigger}
          id={id}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          data-value={selected?.value ?? ''}
          {...aria}
          className={cn(
            'relative flex items-center text-start outline-none transition-colors duration-150 motion-reduce:transition-none',
            field
              ? cn(fieldClass(invalid), 'pe-[44px] focus:pe-[43px]', !value && 'text-muted')
              : cn(
                  'h-11 w-[191px] rounded-sm border bg-paper ps-s12 pe-[36px] text-body-m hover:border-ink-2 focus:border-2 focus:border-ember focus:pe-[35px] focus:ps-[11px] disabled:border-line disabled:bg-sand disabled:text-muted-soft',
                  value ? 'border-ink-2 text-ink' : 'border-line text-ink-2',
                ),
            open && 'border-2 border-ember',
            className,
          )}
        >
          <span className="min-w-0 flex-1 truncate">{selected?.label}</span>
          <CaretDown size={16} aria-hidden className={cn('pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink-2', field ? 'end-s16' : 'end-s12', disabled && 'text-muted-soft')} />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 max-sm:bg-scrim/55" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (searchable ? (e.currentTarget as HTMLElement).querySelector('input') : list.current)?.focus();
          }}
          style={place}
          className="fixed z-50 flex flex-col overflow-hidden rounded-md border border-line bg-paper shadow-float max-sm:!inset-x-0 max-sm:!bottom-0 max-sm:!top-auto max-sm:!left-0 max-sm:!w-full max-sm:!max-h-[70dvh] max-sm:rounded-b-none max-sm:rounded-t-lg"
        >
          <Dialog.Title className="px-s16 pt-s16 text-h3 text-ink sm:sr-only">{title}</Dialog.Title>
          {searchable && (
            <label className="m-s8 flex h-10 shrink-0 items-center gap-s8 rounded-sm border border-line bg-bg px-s12">
              <MagnifyingGlass size={16} className="shrink-0 text-ink-2" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  onSearch?.(e.target.value);
                  setActive(0);
                }}
                onKeyDown={move}
                placeholder={t('search')}
                aria-label={t('search')}
                aria-controls={listId}
                aria-activedescendant={activeId}
                className="min-w-0 flex-1 bg-transparent text-body-m text-ink outline-none placeholder:text-muted"
              />
            </label>
          )}
          <ul ref={list} id={listId} role="listbox" aria-label={title} tabIndex={searchable ? -1 : 0} aria-activedescendant={searchable ? undefined : activeId} onKeyDown={move} className="flex-1 overflow-y-auto py-s4 outline-none">
            {shown.map((o, i) => (
              <li
                key={o.value}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={o.value === selected?.value}
                aria-disabled={o.disabled || undefined}
                data-value={o.value}
                data-active={i === active || undefined}
                onPointerMove={() => setActive(i)}
                onClick={() => choose(o)}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center gap-s8 px-s12 text-body-m text-ink',
                  i === active && 'bg-sand',
                  o.disabled && 'cursor-default text-muted-soft',
                )}
              >
                <span className="flex-1">{o.label}</span>
                {o.value === selected?.value && <Check size={16} aria-hidden className="text-ember" />}
              </li>
            ))}
            {shown.length === 0 && <li className="px-s12 py-s12 text-body-m text-muted">{t('none')}</li>}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
