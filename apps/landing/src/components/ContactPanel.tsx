"use client";
import Image from "next/image";
import { Link } from "@jazlah/ui";
import { contact } from "@/content/contact";
import { newTab, useChannels } from "@/features/settings/useChannels";
import type { Locale } from "@/site";

/** The contact page's main panel: every channel with its number or address in full. */
export function ContactPanel({ lang }: { lang: Locale }) {
  const t = contact[lang];
  return (
    <section className="contact-panel inverse" aria-labelledby="channels-title">
      <Image src="/images/cutouts/ram.webp" alt="" width={693} height={810} className="contact-ram" />
      <h2 id="channels-title" className="text-web-3xl leading-heading">
        {t.channels.title}
      </h2>
      <ul className="mt-s24 grid gap-s12">
        {useChannels(lang).map((channel) => (
          <li key={channel.key}>
            <Link className="contact-row" href={channel.href} {...newTab(channel)}>
              <span className="text-gold-bright">{channel.icon}</span>
              <span className="min-w-0">
                <span className="block text-web-sm text-white/80">{channel.label}</span>
                <bdi dir="ltr" className="block break-words text-web-lg font-bold">
                  {channel.value}
                </bdi>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="contact-tip">
        <p className="font-bold">{t.tip.title}</p>
        <ul className="mt-s8 list-disc space-y-s4 ps-s20 text-white/90">
          {t.tip.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
