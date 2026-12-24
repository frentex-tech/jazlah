import Image from "next/image";
import { Link } from "@jazlah/ui";
import { Dunes } from "@jazlah/ui/dunes";
import { CheckIcon } from "@jazlah/icons";
import { CitiesText } from "@/components/Cities";
import { DashboardTour } from "@/components/DashboardTour";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Forward, SectionHeader } from "@/components/SectionHeader";
import { partners } from "@/content/partners";
import { langOf, pageMetadata, type LangParams } from "@/seo";
import { partnerApplyUrl, partnerSignInUrl } from "@/site";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(lang, "partners/", partners[lang].title, partners[lang].description);
}

export default async function Partners({ params }: LangParams) {
  const lang = await langOf(params);
  const { hero, tour, commission, join, faqTitle, faq, endTitle } = partners[lang];
  return (
    <>
      <Header lang={lang} path="partners/" />
      <main id="main">
        <section className="partner-hero meets-page inverse">
          <div className="partner-photo">
            <Image src="/images/butcher-block.jpg" alt={hero.photo} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-bottom" />
          </div>
          <div className="wrap">
            <div className="partner-say">
              <h1 className="display text-web-4xl leading-heading lg:text-web-5xl">
                <CitiesText lang={lang} text={hero.title} />
              </h1>
              <p className="mt-s16 max-w-s52ch text-web-lg text-white/90">{hero.lead}</p>
              <div className="mt-s28 flex flex-wrap items-center gap-x-s24 gap-y-s12">
                <Link className="action-gold" href={partnerApplyUrl(lang)}>
                  {hero.apply}
                  <Forward />
                </Link>
                <p className="flex flex-wrap items-center gap-x-s8 text-white/85">
                  {hero.have}
                  <Link className="inline-flex items-center font-semibold text-white underline underline-offset-4" href={partnerSignInUrl(lang)}>
                    {hero.signIn}
                  </Link>
                </p>
              </div>
              <p className="mt-s20 text-web-sm text-white/85">{hero.note}</p>
            </div>
          </div>
          <Dunes ridge="light" />
        </section>

        <section className="wrap py-section" aria-labelledby="tour-title">
          <SectionHeader id="tour-title" title={tour.title} lead={tour.lead} />
          <DashboardTour lang={lang} />
        </section>

        <section className="wrap grid gap-s32 py-section lg:grid-cols-story lg:gap-s64" aria-labelledby="commission-title">
          <div>
            <h2 id="commission-title" className="section-title">{commission.title}</h2>
            <p className="mt-s16 max-w-s52ch text-web-lg text-ink-2">{commission.lead}</p>
          </div>
          <dl className="divide-y divide-border border-y border-border">
            {commission.rows.map((row) => (
              <div key={row.name} className="flex flex-wrap items-start justify-between gap-x-s24 gap-y-s8 py-s18">
                <div className="min-w-0 flex-1">
                  <dt className="font-bold md:text-web-lg">{row.name}</dt>
                  <dd className="mt-s4 text-ink-2">{row.text}</dd>
                </div>
                <dd className={"shrink-0 font-semibold " + (row.on ? "text-primary" : "text-success")}>{row.on ? commission.on : commission.off}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="wrap py-section" aria-labelledby="join-title">
          <div className="partner-join inverse">
            <div>
              <h2 id="join-title" className="text-web-3xl leading-heading">{join.title}</h2>
              <ol className="partner-steps">
                {join.steps.map((step, i) => (
                  <li key={step.title}>
                    <span aria-hidden className="partner-step">{i + 1}</span>
                    <div>
                      <h3 className="text-web-xl text-gold-bright">{step.title}</h3>
                      <p className="mt-s4 text-white/90">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="on-light self-start rounded-card bg-surface p-s24 text-ink md:p-s32">
              <h3 className="text-web-xl">{join.needTitle}</h3>
              <ul className="mt-s16 grid gap-s14">
                {join.need.map((item) => (
                  <li key={item} className="flex gap-s12 font-medium">
                    <CheckIcon aria-hidden size={22} weight="bold" className="mt-s4 shrink-0 text-primary" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-s16 border-t border-border pt-s16 text-web-sm text-ink-2">{join.optional}</p>
              <Link className="action-primary mt-s20 w-full" href={partnerApplyUrl(lang)}>
                {join.apply}
                <Forward />
              </Link>
            </div>
          </div>
        </section>

        <section className="wrap grid gap-s24 pb-section lg:grid-cols-story lg:gap-s64" aria-labelledby="partner-faq">
          <h2 id="partner-faq" className="section-title">{faqTitle}</h2>
          <dl className="divide-y divide-border border-y border-border">
            {faq.map((item) => (
              <div key={item.q} className="py-s20">
                <dt className="font-bold md:text-web-lg">{item.q}</dt>
                <dd className="mt-s8 max-w-s62ch text-ink-2">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="wrap pb-section">
          <div className="contact-band inverse">
            <h2 className="text-web-2xl leading-heading">{endTitle}</h2>
            <Link className="action-gold" href={partnerApplyUrl(lang)}>
              {hero.apply}
              <Forward />
            </Link>
          </div>
        </section>
      </main>
      <Footer lang={lang} />
    </>
  );
}
