"use client";
import Image from "next/image";
import type { ReactNode } from "react";
import { Tabs } from "@jazlah/ui";
import { CheckIcon } from "@jazlah/icons";
import { partners } from "@/content/partners";
import type { Locale } from "@/site";

/** The partner dashboard, one section at a time, beside a drawing of that section. */
export function DashboardTour({ lang }: { lang: Locale }) {
  const t = partners[lang].tour;
  const { orders, products, earnings } = t;
  const panel = (part: { title: string; points: string[] }, drawing: ReactNode) => (
    <div className="tour">
      <div>
        <h3 className="text-web-2xl leading-heading">{part.title}</h3>
        <ul className="mt-s20 grid gap-s16">
          {part.points.map((point) => (
            <li key={point} className="flex gap-s12">
              <CheckIcon aria-hidden size={22} weight="bold" className="mt-s4 shrink-0 text-primary" />
              {point}
            </li>
          ))}
        </ul>
      </div>
      <figure>
        <div aria-hidden className="tour-screen">
          <div className="tour-bar">
            <span className="display text-web-lg">{part === orders ? orders.name : part === products ? products.name : earnings.name}</span>
          </div>
          {drawing}
        </div>
        <figcaption className="mt-s12 text-web-sm text-ink-2">{t.example}</figcaption>
      </figure>
    </div>
  );
  return (
    <Tabs
      label={t.label}
      items={[
        {
          name: orders.name,
          content: panel(
            orders,
            <div className="grid gap-s12 p-s16 sm:grid-cols-3">
              {orders.columns.map((column, i) => (
                <div key={column.name}>
                  <p className="mb-s8 text-web-sm font-bold text-ink-2">{column.name}</p>
                  <div className="rounded-control border border-border bg-surface p-s14">
                    <p className="font-bold">{column.item}</p>
                    <p className="mt-s4 text-web-sm text-ink-2">{column.detail}</p>
                    <p className={"mt-s14 rounded-control py-s8 text-center text-web-sm font-semibold " + (i ? "border border-primary text-primary" : "bg-primary text-white")}>
                      {column.action}
                    </p>
                  </div>
                </div>
              ))}
            </div>,
          ),
        },
        {
          name: products.name,
          content: panel(
            products,
            <div className="grid divide-y divide-border px-s16">
              {products.items.map((item) => (
                <div key={item.image} className="flex items-center gap-s16 py-s14">
                  <Image src={`/images/about/${item.image}.webp`} alt="" width={800} height={800} className="size-s64 rounded-control object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{item.name}</p>
                    <p className="text-web-sm text-ink-2">{item.detail}</p>
                  </div>
                  <span className="flex items-center gap-s8 text-web-sm">
                    {item.on ? products.on : products.off}
                    <span className="tour-switch" data-on={item.on} />
                  </span>
                </div>
              ))}
            </div>,
          ),
        },
        {
          name: earnings.name,
          content: panel(
            earnings,
            <div className="p-s16">
              <div className="divide-y divide-border rounded-control border border-border bg-surface px-s16">
                {earnings.rows.map((row) => (
                  <p key={row.name} className="flex justify-between gap-s12 py-s14 last:font-bold last:text-primary">
                    <span>{row.name}</span>
                    <span>{row.value}</span>
                  </p>
                ))}
              </div>
              <p className="mt-s12 flex flex-wrap justify-between gap-s8 rounded-control bg-primary-soft p-s16">
                <span>{earnings.payout}</span>
                <span className="font-bold">{earnings.payoutValue}</span>
              </p>
            </div>,
          ),
        },
      ]}
    />
  );
}
