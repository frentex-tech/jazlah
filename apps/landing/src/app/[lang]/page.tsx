import { Link } from '@/shared/ui';
import { Mark, LightMark } from '@/shared/icons';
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
          <Mark aria-hidden="true" width={746} height={345} className="pointer-events-none absolute -start-s96 top-s40 h-auto w-art max-w-none opacity-faint" />
          <div className="wrap relative grid items-end gap-s48 pb-s64 pt-s56 md:grid-cols-hero md:pb-s96 md:pt-s80">
            <div className="pb-s8">
              <p className="inline-flex items-center gap-s8 rounded-pill border border-gold/40 px-s16 py-s6 text-web-sm text-gold-light">
                <span aria-hidden="true" className="h-s8 w-s8 rounded-full bg-success" />
                {t.hero.coverage}
              </p>
              <h1 className="display mt-s24 text-balance text-hero leading-hero text-paper">{t.hero.title}</h1>
              <p className="mt-s24 max-w-xl text-web-lg text-paper/80">{t.hero.lead}</p>
              <div className="mt-s36">
                <StoreButtons lang={lang} />
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-md">
              <div aria-hidden="true" className="arch absolute inset-0 translate-x-s12 translate-y-s12 border border-gold/50 rtl:-translate-x-s12" />
              <div className="arch relative aspect-portrait bg-brand">
                <img src="/images/lamb-raw.jpg" alt={t.hero.imageAlt} width={1200} height={801} fetchPriority="high" className="h-full w-full object-cover" />
              </div>
            </div>
          </div>
        </section>

        <div className="on-light">
          {/* About */}
          <section id="about" aria-labelledby="about-title" className="py-s80 md:py-s112">
            <div className="wrap grid items-center gap-s48 md:grid-cols-story md:gap-s80">
              <div className="arch mx-auto aspect-arch w-full max-w-sm bg-sand">
                <img src="/images/butcher-block.jpg" alt={t.about.imageAlt} width={656} height={1200} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <div>
                <h2 id="about-title" className="display text-web-4xl text-brand md:text-web-5xl">{t.about.title}</h2>
                <p className="mt-s24 text-web-xl leading-relaxed text-ink">{t.about.lead}</p>
                {t.about.body.map((p) => (
                  <p key={p} className="mt-s16 max-w-s62ch text-ink-2">{p}</p>
                ))}
                <blockquote className="display mt-s40 border-s-4 border-gold ps-s24 text-web-2xl leading-snug text-gold-text md:text-quote">
                  {t.about.quote}
                </blockquote>
              </div>
            </div>
          </section>

          {/* Livestock */}
          <section id="livestock" aria-labelledby="livestock-title" className="bg-paper py-s80 md:py-s112">
            <div className="wrap">
              <div className="grid items-end gap-s40 md:grid-cols-livestock">
                <div>
                  <h2 id="livestock-title" className="display text-web-4xl text-brand md:text-web-5xl">{t.livestock.title}</h2>
                  <p className="mt-s20 max-w-s60ch text-web-lg text-ink-2">{t.livestock.lead}</p>
                </div>
                <div className="arch-sm hidden aspect-landscape bg-sand md:block">
                  <img src="/images/cuts.jpg" alt={t.livestock.imageAlt} width={736} height={662} loading="lazy" className="h-full w-full object-cover" />
                </div>
              </div>
              <div className="mt-s56 grid gap-x-s48 gap-y-s48 md:grid-cols-3">
                {t.livestock.groups.map((g) => (
                  <div key={g.name}>
                    <h3 className="border-b-2 border-gold pb-s12 text-web-lg font-bold text-ink">{g.name}</h3>
                    <dl className="mt-s8">
                      {g.items.map((i) => (
                        <div key={i.name} className="border-b border-line py-s20">
                          <dt className="display text-web-2xl text-brand">{i.name}</dt>
                          <dd className="mt-s4 text-ink-2">{i.text}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
              <p className="mt-s40 max-w-s70ch text-caption-web text-ink-2">{t.livestock.note}</p>
            </div>
          </section>

          {/* From our products: read from the catalog when the page opens */}
          <FeaturedProducts lang={lang} />
        </div>

        {/* How it works: the order slip */}
        <section id="how" aria-labelledby="how-title" className="bg-brand py-s80 text-paper md:py-s112">
          <div className="wrap grid items-center gap-s56 md:grid-cols-steps">
            <div>
              <h2 id="how-title" className="display text-web-4xl md:text-web-5xl">{t.how.title}</h2>
              <p className="mt-s20 max-w-md text-web-lg text-paper/80">{t.how.lead}</p>
            </div>
            <div className="on-light mx-auto w-full max-w-xl -rotate-1 drop-shadow-slip">
              <div className="perforated" />
              <div className="bg-paper px-s28 pb-s24 pt-s16 text-ink sm:px-s40">
                <div className="flex items-center justify-between border-b-2 border-dashed border-line pb-s16">
                  <p className="display text-web-xl text-brand">{t.how.slip}</p>
                  <LightMark aria-hidden="true" width={64} height={30} className="h-s30 w-auto" />
                </div>
                <ol className="divide-y divide-dashed divide-line">
                  {t.how.steps.map((s, i) => (
                    <li key={s.title} className="flex gap-s20 py-s20">
                      <span aria-hidden="true" className="display flex h-s40 w-s40 shrink-0 items-center justify-center rounded-full border-2 border-gold text-web-lg text-gold-text">
                        {digits(lang, i + 1)}
                      </span>
                      <div>
                        <h3 className="font-bold text-ink">{s.title}</h3>
                        <p className="mt-s4 text-caption-web text-ink-2">{s.text}</p>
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
          <section id="cutting" aria-labelledby="cutting-title" className="py-s80 md:py-s112">
            <div className="wrap">
              <div className="grid gap-s48 md:grid-cols-cutting md:gap-s64">
                <div>
                  <h2 id="cutting-title" className="display text-web-4xl text-brand md:text-web-5xl">{t.cutting.title}</h2>
                  <p className="mt-s20 max-w-s60ch text-web-lg text-ink-2">{t.cutting.lead}</p>
                  <div className="mt-s48 grid gap-s40 sm:grid-cols-2">
                    {(
                      [
                        [t.cutting.cutsTitle, t.cutting.cuts],
                        [t.cutting.packTitle, t.cutting.packs],
                        [t.cutting.extrasTitle, t.cutting.extras],
                      ] as const
                    ).map(([title, items]) => (
                      <div key={title}>
                        <h3 className="text-web-lg font-bold text-ink">{title}</h3>
                        <ul className="mt-s16 space-y-s12">
                          {items.map((i) => (
                            <li key={i} className="flex gap-s12 text-ink-2">
                              <Diamond />
                              <span>{i}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <p className="mt-s40 max-w-s70ch rounded-md bg-gold-bg px-s20 py-s16 text-caption-web text-ink-2">{t.cutting.note}</p>
                </div>
                <div className="arch mx-auto hidden aspect-arch w-full max-w-sm self-center bg-sand md:block">
                  <img src="/images/ribeye-paper.jpg" alt={t.cutting.imageAlt} width={800} height={1200} loading="lazy" className="h-full w-full object-cover" />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Occasions */}
        <section id="occasions" aria-labelledby="occasions-title" className="relative overflow-hidden bg-brand-deep py-s80 text-paper md:py-s112">
          <img src="/images/steaks-dark.jpg" alt="" aria-hidden="true" width={1200} height={800} loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-b from-brand-deep/50 via-brand-deep/80 to-brand-deep" aria-hidden="true" />
          <div className="wrap relative">
            <h2 id="occasions-title" className="display max-w-2xl text-web-4xl md:text-web-5xl">{t.occasions.title}</h2>
            <p className="mt-s20 max-w-s60ch text-web-lg text-paper/80">{t.occasions.lead}</p>
            <ul className="mt-s56 grid gap-x-s40 gap-y-s40 sm:grid-cols-2 lg:grid-cols-4">
              {t.occasions.items.map((o) => (
                <li key={o.title} className="border-t border-gold/60 pt-s20">
                  <h3 className="display text-web-2xl text-gold-light">{o.title}</h3>
                  <p className="mt-s12 text-paper/80">
                    {o.text}
                    {"email" in o && (
                      <>
                        {' '}
                        <Link href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className="text-gold-light underline underline-offset-4">
                          {CONTACT_EMAIL}
                        </Link>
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
          <section aria-labelledby="why-title" className="bg-paper py-s80 md:py-s112">
            <div className="wrap">
              <h2 id="why-title" className="display text-web-4xl text-brand md:text-web-5xl">{t.why.title}</h2>
              <ul className="mt-s48 grid gap-x-s64 gap-y-s40 md:grid-cols-2">
                {t.why.items.map((w) => (
                  <li key={w.title} className="flex gap-s16">
                    <Diamond className="bg-gold" />
                    <div>
                      <h3 className="text-web-xl font-bold text-ink">{w.title}</h3>
                      <p className="mt-s8 max-w-s52ch text-ink-2">{w.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Coverage */}
          <section aria-labelledby="coverage-title" className="bg-sand py-s80 md:py-s96">
            <div className="wrap grid items-center gap-s40 md:grid-cols-2">
              <div>
                <h2 id="coverage-title" className="display text-web-4xl text-brand md:text-web-5xl">{t.coverage.title}</h2>
                <p className="mt-s20 max-w-s52ch text-web-lg text-ink-2">{t.coverage.lead}</p>
              </div>
              <ul className="flex flex-col gap-s8">
                {t.coverage.cities.map((c) => (
                  <li key={c} className="display text-city leading-tight text-brand">
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        {/* Vendors */}
        <section aria-labelledby="vendor-title" className="bg-brand py-s64 text-paper">
          <div className="wrap flex flex-col items-start justify-between gap-s32 md:flex-row md:items-center">
            <div>
              <h2 id="vendor-title" className="display text-web-3xl md:text-web-4xl">{t.vendor.title}</h2>
              <p className="mt-s12 max-w-2xl text-paper/80">{t.vendor.text}</p>
            </div>
            <Link href={VENDOR_APPLY_URL} className="shrink-0 rounded-pill bg-gold px-s28 py-s12 font-medium text-brand-deep hover:bg-gold-light">
              {t.vendor.cta}
            </Link>
          </div>
        </section>

        {/* Download */}
        <section id="download" aria-labelledby="download-title" className="on-light py-s80 md:py-s112">
          <div className="wrap flex flex-col items-center text-center">
            <LightMark aria-hidden="true" width={120} height={56} className="h-s56 w-auto" />
            <h2 id="download-title" className="display mt-s24 text-web-4xl text-brand md:text-web-5xl">{t.download.title}</h2>
            <p className="mt-s16 text-web-lg text-ink-2">{t.download.text}</p>
            <div className="mt-s32">
              <StoreButtons lang={lang} tone="light" />
            </div>
          </div>
        </section>
      </main>
      <Footer lang={lang} />
    </>
  );
}
