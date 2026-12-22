import Image from "next/image";
import { Link } from "@jazlah/ui";
import {
  BasketIcon,
  CalendarCheckIcon,
  CreditCardIcon,
  KnifeIcon,
  PackageIcon,
  ReceiptIcon,
  StorefrontIcon,
  TruckIcon,
} from "@jazlah/icons";
import { landing } from "@/content/landing";
import { store } from "@/content/store";
import { common } from "@/content/common";
import { CONTACT_EMAIL, url, type Locale } from "@/site";
import { Forward } from "@/components/SectionHeader";

/** A short label above a section title. */
export function Eyebrow({ children, dark }: { children: string; dark?: boolean }) {
  return <p className={"eyebrow" + (dark ? " text-white/80" : "")}>{children}</p>;
}

/** Four promises right under the hero. */
export function TrustBar({ lang }: { lang: Locale }) {
  const icons = [KnifeIcon, StorefrontIcon, PackageIcon, CreditCardIcon];
  return (
    <section aria-label={landing[lang].heroEyebrow} className="border-b border-border bg-white">
      <ul className="wrap grid grid-cols-2 gap-x-s16 gap-y-s20 py-s24 lg:grid-cols-4 lg:py-s32">
        {landing[lang].trust.map((item, i) => {
          const Icon = icons[i];
          return (
            <li key={item.title} data-reveal style={{ "--i": i } as object} className="flex items-start gap-s12">
              <span className="grid size-s48 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                <Icon size={24} aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-web-sm font-bold leading-heading text-ink md:text-web-base">
                  {item.title}
                </span>
                <span className="mt-s4 block text-web-xs text-ink-2 md:text-web-sm">{item.text}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** How ordering works, as a numbered rail. */
export function HowItWorks({ lang }: { lang: Locale }) {
  const copy = store[lang];
  const icons = [BasketIcon, CalendarCheckIcon, ReceiptIcon];
  return (
    <section className="bg-surface-muted py-section" aria-labelledby="how-title">
      <div className="wrap">
        <div data-reveal className="mb-s32 max-w-feature">
          <Eyebrow>{landing[lang].howEyebrow}</Eyebrow>
          <h2 id="how-title" className="section-title">
            {common[lang].nav.how}
          </h2>
        </div>
        <ol className="grid gap-s16 md:grid-cols-3 md:gap-s24">
          {copy.steps.map((step, i) => {
            const Icon = icons[i];
            return (
              <li
                key={step}
                data-reveal
                style={{ "--i": i } as object}
                className="lift relative overflow-hidden rounded-card border border-border bg-white p-s24"
              >
                <span aria-hidden className="display absolute end-s20 top-s16 text-web-5xl leading-none text-primary-soft">
                  {i + 1}
                </span>
                <span className="relative grid size-s48 place-items-center rounded-control bg-primary text-white">
                  <Icon size={24} aria-hidden />
                </span>
                <h3 className="relative mb-s8 mt-s20 text-web-xl">{step}</h3>
                <p className="relative text-ink-2">{copy.instructions[i]}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/** Why Jazla: one strong photo and four reasons. */
export function WhyJazla({ lang }: { lang: Locale }) {
  const t = landing[lang];
  const icons = [ReceiptIcon, KnifeIcon, CalendarCheckIcon, TruckIcon];
  return (
    <section className="wrap py-section" aria-labelledby="why-title">
      <div className="grid items-center gap-s32 lg:grid-cols-2 lg:gap-s64">
        <div data-reveal className="zoom-media relative aspect-portrait overflow-hidden rounded-card md:aspect-landscape lg:aspect-portrait">
          <Image
            src="/images/butcher-block.jpg"
            alt=""
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
          <span className="absolute bottom-s16 start-s16 rounded-control bg-white px-s16 py-s12 text-web-sm font-bold text-ink shadow-pop">
            {t.heroEyebrow}
          </span>
        </div>
        <div>
          <div data-reveal>
            <Eyebrow>{t.whyEyebrow}</Eyebrow>
            <h2 id="why-title" className="section-title">
              {t.whyTitle}
            </h2>
            <p className="mt-s12 max-w-s52ch text-ink-2 md:text-web-lg">{t.whyLead}</p>
          </div>
          <ul className="mt-s32 grid gap-s24 sm:grid-cols-2">
            {t.why.map((item, i) => {
              const Icon = icons[i];
              return (
                <li key={item.title} data-reveal style={{ "--i": i } as object}>
                  <span className="grid size-s40 place-items-center rounded-control border border-border text-primary">
                    <Icon size={22} aria-hidden />
                  </span>
                  <h3 className="mb-s4 mt-s12 text-web-lg">{item.title}</h3>
                  <p className="text-web-sm text-ink-2">{item.text}</p>
                </li>
              );
            })}
          </ul>
          <Link data-reveal className="action-primary mt-s32 px-s24" href={url(lang, "products/")}>
            {t.whyCta}
            <Forward />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Frequently asked questions as a native, keyboard-friendly accordion. */
export function Faq({ lang }: { lang: Locale }) {
  const t = landing[lang];
  return (
    <section className="wrap py-section" aria-labelledby="faq-title">
      <div className="mx-auto max-w-faq">
        <div data-reveal className="mb-s24 text-center">
          <Eyebrow>{t.faqEyebrow}</Eyebrow>
          <h2 id="faq-title" className="section-title">
            {t.faqTitle}
          </h2>
        </div>
        <div data-reveal className="divide-y divide-border border-y border-border">
          {t.faq.map((item, i) => (
            <details key={item.q} className="faq-item" open={i === 0}>
              <summary>
                <span>{item.q}</span>
                <span aria-hidden className="faq-sign" />
              </summary>
              <p className="faq-body pb-s20 text-ink-2 md:text-web-lg">{item.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-s24 text-center">
          <Link className="action-link" href={`mailto:${CONTACT_EMAIL}`}>
            {t.faqMore}
            <Forward />
          </Link>
        </p>
      </div>
    </section>
  );
}
