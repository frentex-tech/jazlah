"use client";
import Image from "next/image";
import { useState } from "react";
import { Button } from "@jazlah/ui";
import { CheckIcon, TruckIcon } from "@jazlah/icons";
import { formatNumber } from "@jazlah/ui/format";
import { landing } from "@/content/landing";
import type { Locale } from "@/site";

function Chips({ label, items, start }: { label: string; items: string[]; start: number }) {
  const [on, setOn] = useState(start);
  return (
    <div role="group" aria-label={label}>
      <p className="text-web-sm font-semibold text-ink-2">{label}</p>
      <div className="mt-s8 flex flex-wrap gap-s8">
        {items.map((item, i) => (
          <Button
            key={item}
            aria-pressed={i === on}
            onClick={() => setOn(i)}
            className="rounded-control border border-border-strong bg-surface px-s16 text-web-sm text-ink aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-white"
          >
            {item}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** Ordering in three moves. Each one shows the real control you will use, and it works. */
export function HowItWorks({ lang }: { lang: Locale }) {
  const t = landing[lang];
  const demos = [
    <div key="cut" className="grid gap-s16">
      <div className="flex items-center gap-s12">
        <Image src="/images/butcher-block.jpg" alt="" width={144} height={144} className="size-s72 shrink-0 rounded-control object-cover" />
        <p className="font-bold">
          {t.mock.product}
          <span className="block text-web-sm font-normal text-ink-2">{t.mock.size}</span>
        </p>
      </div>
      <Chips label={t.demo.cutLabel} items={t.demo.cuts} start={0} />
    </div>,
    <Chips key="day" label={t.demo.dayLabel} items={t.demo.days} start={4} />,
    <ol key="track" className="grid gap-s14">
      {t.mock.steps.map((step, i) => (
        <li key={step} className="flex items-center gap-s12">
          <span
            className={
              "grid size-s28 shrink-0 place-items-center rounded-full " +
              (i < 2 ? "bg-primary text-white" : i === 2 ? "bg-gold-bright text-primary-deep" : "border-2 border-border-strong")
            }
          >
            {i < 2 ? <CheckIcon aria-hidden size={14} weight="bold" /> : i === 2 ? <TruckIcon aria-hidden size={16} weight="fill" /> : null}
          </span>
          <span className={i === 2 ? "font-bold text-primary" : i < 2 ? "font-medium" : "text-ink-3"}>{step}</span>
        </li>
      ))}
    </ol>,
  ];
  return (
    <section className="wrap py-section" aria-labelledby="how-title">
      <h2 id="how-title" className="section-title">
        {t.howTitle}
      </h2>
      <ol className="mt-s32 border-t border-border-strong">
        {t.how.map((step, i) => (
          <li key={step.title} data-reveal className="grid items-center gap-s20 border-b border-border-strong py-s32 md:grid-cols-2 md:gap-s64 md:py-s40">
            <div className="flex items-start gap-s20">
              <span aria-hidden className="display text-web-5xl leading-none text-primary">
                {formatNumber(i + 1)}
              </span>
              <div>
                <h3 className="text-web-2xl leading-heading">{step.title}</h3>
                <p className="mt-s8 text-ink-2 md:text-web-lg">{step.text}</p>
              </div>
            </div>
            <div className="rounded-card border border-border bg-surface p-s20 md:p-s24">{demos[i]}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
