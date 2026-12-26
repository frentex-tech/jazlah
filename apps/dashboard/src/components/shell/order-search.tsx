'use client';

import { MagnifyingGlass } from '@phosphor-icons/react';
import { useRouter } from '@/i18n/navigation';

/** The top bar's search (QA U-24): Enter opens the panel's orders list filtered by what was typed (its `q`). */
export function OrderSearch({ panel, label }: { panel: 'admin' | 'vendor'; label: string }) {
  const router = useRouter();
  return (
    <form
      role="search"
      className="flex h-11 w-[360px] items-center gap-s8 rounded-sm border border-line bg-sand/60 px-s12 transition-colors duration-150 focus-within:border-ember focus-within:bg-paper max-md:hidden md:min-w-0 md:flex-1 lg:max-w-[360px]"
      onSubmit={(e) => {
        e.preventDefault();
        const q = String(new FormData(e.currentTarget).get('q') ?? '').trim();
        if (q) router.push(`/${panel}/orders?q=${encodeURIComponent(q)}`);
      }}
    >
      <MagnifyingGlass size={18} className="shrink-0 text-muted" aria-hidden />
      <input
        name="q"
        type="search"
        placeholder={label}
        aria-label={label}
        className="min-w-0 flex-1 bg-transparent text-body-m text-ink outline-none placeholder:text-muted"
      />
    </form>
  );
}
