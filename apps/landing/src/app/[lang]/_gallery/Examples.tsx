"use client";
import { useState } from "react";
import * as UI from "@/shared/ui";
import { MagnifyingGlassIcon } from "@/shared/icons";
import { gallery } from "@/content/gallery";
import type { Locale } from "@/site";
export function Examples({ lang }: { lang: Locale }) {
  const t = gallery[lang];
  return (
    <main className="wrap on-light py-s32">
      <h1 className="display text-web-4xl">{t.title}</h1>
      {t.states.map((title, i) => (
        <section key={title} className="my-s32">
          <h2 className="mb-s16 text-web-2xl">{title}</h2>
          <Sample lang={lang} i={i} />
        </section>
      ))}
    </main>
  );
}
function Sample({ lang, i }: { lang: Locale; i: number }) {
  const [value, set] = useState(i === 5 ? 0 : 2);
  const t = gallery[lang];
  const busy = { disabled: i === 2, loading: i === 3 };
  const label = i === 6 ? t.long : t.label;
  const field = {
    ...busy,
    label,
    hint: t.hint,
    error: i === 4 ? t.error : undefined,
  };
  const text = { ...field, placeholder: t.placeholder };
  const modal = { ...busy, label, close: t.close };
  return (
    <UI.Card>
      <div className="grid gap-s20 md:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-wrap items-center gap-s8">
          <UI.Button {...busy} data-focus={i === 1 ? "yes" : undefined}>
            {i === 6 ? label : t.next}
          </UI.Button>
          <UI.IconButton {...busy} label={label}>
            <MagnifyingGlassIcon aria-hidden />
          </UI.IconButton>
          <UI.Link
            {...busy}
            href={"/" + lang + "/"}
            className="inline-flex items-center underline"
          >
            {label}
          </UI.Link>
        </div>
        <UI.TextField {...text} defaultValue={i === 5 ? "" : label} />
        <UI.PhoneField {...text} />
        <UI.OtpField {...text} />
        <UI.Textarea {...text} />
        <UI.Select {...text}>
          <option value="1">{label}</option>
        </UI.Select>
        <UI.RadioGroup {...field}>
          <UI.RadioCard {...field} name={"radio" + i} />
          <UI.RadioCard label={t.next} name={"radio" + i} />
        </UI.RadioGroup>
        <UI.CheckboxField {...field} />
        <UI.Switch {...field} />
        <UI.QuantityStepper
          {...field}
          value={value}
          onChange={set}
          minus={t.minus}
          plus={t.plus}
        />
        <div className="flex flex-wrap gap-s8">
          <UI.Dialog {...modal}>{t.hint}</UI.Dialog>
          <UI.Sheet {...modal}>{t.hint}</UI.Sheet>
        </div>
        <UI.Toast>{label}</UI.Toast>
        <UI.Skeleton />
        <UI.Spinner />
        <UI.EmptyState>{t.empty}</UI.EmptyState>
        <UI.ErrorState>{t.error}</UI.ErrorState>
        <div>
          <UI.Badge>{label}</UI.Badge>{" "}
          <UI.PriceTag lang={lang} halalas={12345} />
        </div>
        <UI.StatusTimeline current={0} steps={[label, t.next]} />
        <div>
          <UI.Tabs
            {...busy}
            label={label}
            items={[
              { name: label, content: t.hint },
              { name: t.next, content: t.empty },
            ]}
          />
        </div>
      </div>
      <UI.StickyActionBar>
        <UI.Button {...busy}>{t.next}</UI.Button>
      </UI.StickyActionBar>
    </UI.Card>
  );
}
