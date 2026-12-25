"use client";
import { Link } from "@jazlah/ui";
import { contact } from "@/content/contact";
import { newTab, useChannels } from "@/features/settings/useChannels";
import type { Locale } from "@/site";

/** Closes a help page: the ways to reach support, for whoever did not find the answer above. */
export function ContactBand({ lang }: { lang: Locale }) {
  const t = contact[lang].band;
  return (
    <section className="contact-band inverse">
      <div>
        <h2 className="text-web-2xl leading-heading">{t.title}</h2>
        <p className="mt-s4 text-white/90">{t.text}</p>
      </div>
      <div className="flex flex-wrap gap-s12">
        {useChannels(lang).map((channel) => (
          <Link key={channel.key} className="action-inverse" href={channel.href} {...newTab(channel)}>
            {channel.icon}
            {channel.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
