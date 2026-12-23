import { Button } from '@jazlah/ui';
import { text, type Category } from '@/catalog';
import type { Locale } from '@/site';

/** The category filter above a list of products. `all` is the value that means no filter. */
export function CategoryChips({ lang, categories, value, all, allLabel, onChange }: {
  lang: Locale;
  categories: Category[];
  value: string;
  all: string;
  allLabel: string;
  onChange: (id: string) => void;
}) {
  const chip = (id: string, label: string) => {
    const on = value === id;
    return (
      <li key={id} className="max-w-full shrink-0 break-words">
        <Button
          type="button"
          aria-pressed={on}
          onClick={() => onChange(id)}
          className={`rounded-control border px-s20 py-s8 text-caption-web motion-safe:transition-colors ${on ? 'border-primary bg-primary font-medium text-white' : 'border-border bg-surface text-ink-2 hover:border-primary hover:text-ink'}`}
        >
          {label}
        </Button>
      </li>
    );
  };
  return (
    <ul className="rail lg:flex-wrap">
      {chip(all, allLabel)}
      {categories.map((c) => chip(c.id, text(c.name, lang)))}
    </ul>
  );
}
