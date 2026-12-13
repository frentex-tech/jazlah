import { CONTACT_EMAIL, VENDOR_APPLY_URL, type Locale } from '@/site';
import { home } from '@/content/home';
import { langOf, jsonLd, pageMetadata, type LangParams } from '@/seo';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { StoreButtons } from '@/components/StoreButtons';
import { Diamond } from '@/components/Diamond';
import { FeaturedProducts } from '@/components/catalog/FeaturedProducts';

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(lang, '', home[lang].meta.title, home[lang].meta.description);
}

const digits = (lang: Locale, n: number) => n.toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US');

export default async function HomePage({ params }: LangParams) {
  const lang = await langOf(params);
  const t = home[lang];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(lang, t.meta.description)) }} />
      <Header lang={lang} path="" />
      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden bg-brand-deep text-paper">
          <img src="/images/mark-jazla.svg" alt="" aria-hidden="true" width={746} height={345} className="pointer-events-none absolute -start-24 top-10 w-[46rem] max-w-none opacity-[0.06]" />
          <div className="wrap relative grid items-end gap-12 pb-16 pt-14 md:grid-cols-[1.15fr_1fr] md:pb-24 md:pt-20">
            <div className="pb-2">
              <p className="inline-flex items-center gap-2 rounded-pill border border-gold/40 px-4 py-1.5 text-sm text-gold-light">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success" />
                {t.hero.coverage}
              </p>
              <h1 className="display mt-6 text-balance text-[clamp(2.4rem,5.2vw,4rem)] leading-[1.2] text-paper">{t.hero.title}</h1>
              <p className="mt-6 max-w-xl text-lg text-paper/80">{t.hero.lead}</p>
              <div className="mt-9">
                <StoreButtons lang={lang} />
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-md">
              <div aria-hidden="true" className="arch absolute inset-0 translate-x-3 translate-y-3 border border-gold/50 rtl:-translate-x-3" />
              <div className="arch relative aspect-[4/5] bg-brand">
                <img src="/images/lamb-raw.jpg" alt={t.hero.imageAlt} width={1200} height={801} fetchPriority="high" className="h-full w-full object-cover" />
              </div>
            </div>
          </div>
        </section>

        <div className="on-light">
          {/* About */}
          <section id="about" aria-labelledby="about-title" className="py-20 md:py-28">
            <div className="wrap grid items-center gap-12 md:grid-cols-[1fr_1.25fr] md:gap-20">
              <div className="arch mx-auto aspect-[3/4] w-full max-w-sm bg-sand">
                <img src="/images/butcher-block.jpg" alt={t.about.imageAlt} width={656} height={1200} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <div>
                <h2 id="about-title" className="display text-4xl text-brand md:text-5xl">{t.about.title}</h2>
                <p className="mt-6 text-xl leading-relaxed text-ink">{t.about.lead}</p>
                {t.about.body.map((p) => (
                  <p key={p} className="mt-4 max-w-[62ch] text-ink-2">{p}</p>
                ))}
                <blockquote className="display mt-10 border-s-4 border-gold ps-6 text-2xl leading-snug text-gold-text md:text-[1.75rem]">
                  {t.about.quote}
                </blockquote>
              </div>
            </div>
          </section>

          {/* Livestock */}
          <section id="livestock" aria-labelledby="livestock-title" className="bg-paper py-20 md:py-28">
            <div className="wrap">
              <div className="grid items-end gap-10 md:grid-cols-[1.5fr_1fr]">
                <div>
                  <h2 id="livestock-title" className="display text-4xl text-brand md:text-5xl">{t.livestock.title}</h2>
                  <p className="mt-5 max-w-[60ch] text-lg text-ink-2">{t.livestock.lead}</p>
                </div>
                <div className="arch-sm hidden aspect-[4/3] bg-sand md:block">
                  <img src="/images/cuts.jpg" alt={t.livestock.imageAlt} width={736} height={662} loading="lazy" className="h-full w-full object-cover" />
                </div>
              </div>
              <div className="mt-14 grid gap-x-12 gap-y-12 md:grid-cols-3">
                {t.livestock.groups.map((g) => (
                  <div key={g.name}>
                    <h3 className="border-b-2 border-gold pb-3 text-lg font-bold text-ink">{g.name}</h3>
                    <dl className="mt-2">
                      {g.items.map((i) => (
                        <div key={i.name} className="border-b border-line py-5">
                          <dt className="display text-2xl text-brand">{i.name}</dt>
                          <dd className="mt-1 text-ink-2">{i.text}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
              <p className="mt-10 max-w-[70ch] text-[0.95rem] text-muted">{t.livestock.note}</p>
            </div>
          </section>

          {/* From our products: read from the catalog when the page opens */}
          <FeaturedProducts lang={lang} />
        </div>

        {/* How it works: the order slip */}
        <section id="how" aria-labelledby="how-title" className="bg-brand py-20 text-paper md:py-28">
          <div className="wrap grid items-center gap-14 md:grid-cols-[1fr_1.3fr]">
            <div>
              <h2 id="how-title" className="display text-4xl md:text-5xl">{t.how.title}</h2>
              <p className="mt-5 max-w-md text-lg text-paper/80">{t.how.lead}</p>
            </div>
            <div className="on-light mx-auto w-full max-w-xl -rotate-1 drop-shadow-[0_24px_32px_rgba(36,7,9,0.45)]">
              <div className="perforated" />
              <div className="bg-paper px-7 pb-6 pt-4 text-ink sm:px-10">
                <div className="flex items-center justify-between border-b-2 border-dashed border-line pb-4">
                  <p className="display text-xl text-brand">{t.how.slip}</p>
                  <img src="/images/mark-jazla-on-light.svg" alt="" aria-hidden="true" width={64} height={30} className="h-[30px] w-auto" />
                </div>
                <ol className="divide-y divide-dashed divide-line">
                  {t.how.steps.map((s, i) => (
                    <li key={s.title} className="flex gap-5 py-5">
                      <span aria-hidden="true" className="display flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-gold text-lg text-gold-text">
                        {digits(lang, i + 1)}
                      </span>
                      <div>
                        <h3 className="font-bold text-ink">{s.title}</h3>
                        <p className="mt-1 text-[0.95rem] text-ink-2">{s.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="perforated rotate-180" />
            </div>
          </div>
        </section>

        <div className="on-light">
          {/* Cutting and packing */}
          <section id="cutting" aria-labelledby="cutting-title" className="py-20 md:py-28">
            <div className="wrap">
              <div className="grid gap-12 md:grid-cols-[1.6fr_1fr] md:gap-16">
                <div>
                  <h2 id="cutting-title" className="display text-4xl text-brand md:text-5xl">{t.cutting.title}</h2>
                  <p className="mt-5 max-w-[60ch] text-lg text-ink-2">{t.cutting.lead}</p>
                  <div className="mt-12 grid gap-10 sm:grid-cols-2">
                    {(
                      [
                        [t.cutting.cutsTitle, t.cutting.cuts],
                        [t.cutting.packTitle, t.cutting.packs],
                        [t.cutting.extrasTitle, t.cutting.extras],
                      ] as const
                    ).map(([title, items]) => (
                      <div key={title}>
                        <h3 className="text-lg font-bold text-ink">{title}</h3>
                        <ul className="mt-4 space-y-3">
                          {items.map((i) => (
                            <li key={i} className="flex gap-3 text-ink-2">
                              <Diamond />
                              <span>{i}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <p className="mt-10 max-w-[70ch] rounded-md bg-gold-bg px-5 py-4 text-[0.95rem] text-ink-2">{t.cutting.note}</p>
                </div>
                <div className="arch mx-auto hidden aspect-[3/4] w-full max-w-sm self-center bg-sand md:block">
                  <img src="/images/ribeye-paper.jpg" alt={t.cutting.imageAlt} width={800} height={1200} loading="lazy" className="h-full w-full object-cover" />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Occasions */}
        <section id="occasions" aria-labelledby="occasions-title" className="relative overflow-hidden bg-brand-deep py-20 text-paper md:py-28">
          <img src="/images/steaks-dark.jpg" alt="" aria-hidden="true" width={1200} height={800} loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-b from-brand-deep/50 via-brand-deep/80 to-brand-deep" aria-hidden="true" />
          <div className="wrap relative">
            <h2 id="occasions-title" className="display max-w-2xl text-4xl md:text-5xl">{t.occasions.title}</h2>
            <p className="mt-5 max-w-[60ch] text-lg text-paper/80">{t.occasions.lead}</p>
            <ul className="mt-14 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {t.occasions.items.map((o) => (
                <li key={o.title} className="border-t border-gold/60 pt-5">
                  <h3 className="display text-2xl text-gold-light">{o.title}</h3>
                  <p className="mt-3 text-paper/80">
                    {o.text}
                    {"email" in o && (
                      <>
                        {' '}
                        <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className="text-gold-light underline underline-offset-4">
                          {CONTACT_EMAIL}
                        </a>
                      </>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="on-light">
          {/* Why Jazla */}
          <section aria-labelledby="why-title" className="bg-paper py-20 md:py-28">
            <div className="wrap">
              <h2 id="why-title" className="display text-4xl text-brand md:text-5xl">{t.why.title}</h2>
              <ul className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
                {t.why.items.map((w) => (
                  <li key={w.title} className="flex gap-4">
                    <Diamond className="bg-gold" />
                    <div>
                      <h3 className="text-xl font-bold text-ink">{w.title}</h3>
                      <p className="mt-2 max-w-[52ch] text-ink-2">{w.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Coverage */}
          <section aria-labelledby="coverage-title" className="bg-sand py-20 md:py-24">
            <div className="wrap grid items-center gap-10 md:grid-cols-2">
              <div>
                <h2 id="coverage-title" className="display text-4xl text-brand md:text-5xl">{t.coverage.title}</h2>
                <p className="mt-5 max-w-[52ch] text-lg text-ink-2">{t.coverage.lead}</p>
              </div>
              <ul className="flex flex-col gap-2">
                {t.coverage.cities.map((c) => (
                  <li key={c} className="display text-[clamp(2.75rem,7vw,5.5rem)] leading-tight text-brand">
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        {/* Vendors */}
        <section aria-labelledby="vendor-title" className="bg-brand py-16 text-paper">
          <div className="wrap flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div>
              <h2 id="vendor-title" className="display text-3xl md:text-4xl">{t.vendor.title}</h2>
              <p className="mt-3 max-w-2xl text-paper/80">{t.vendor.text}</p>
            </div>
            <a href={VENDOR_APPLY_URL} className="shrink-0 rounded-pill bg-gold px-7 py-3 font-medium text-brand-deep hover:bg-gold-light">
              {t.vendor.cta}
            </a>
          </div>
        </section>

        {/* Download */}
        <section id="download" aria-labelledby="download-title" className="on-light py-20 md:py-28">
          <div className="wrap flex flex-col items-center text-center">
            <img src="/images/mark-jazla-on-light.svg" alt="" aria-hidden="true" width={120} height={56} className="h-14 w-auto" />
            <h2 id="download-title" className="display mt-6 text-4xl text-brand md:text-5xl">{t.download.title}</h2>
            <p className="mt-4 text-lg text-ink-2">{t.download.text}</p>
            <div className="mt-8">
              <StoreButtons lang={lang} tone="light" />
            </div>
          </div>
        </section>
      </main>
      <Footer lang={lang} />
    </>
  );
}
