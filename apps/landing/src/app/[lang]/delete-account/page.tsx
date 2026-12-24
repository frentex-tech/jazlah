import { Link } from "@jazlah/ui";
import { CheckIcon, TrashIcon } from "@jazlah/icons";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PageBanner } from "@/components/PageBanner";
import { Forward } from "@/components/SectionHeader";
import { common } from "@/content/common";
import { deleteAccount } from "@/content/delete-account";
import { langOf, pageMetadata, type LangParams } from "@/seo";
import { CONTACT_EMAIL, url } from "@/site";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  const t = deleteAccount[lang];
  return pageMetadata(lang, "delete-account/", `${t.title} | ${common[lang].siteName}`, t.description);
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  const t = deleteAccount[lang];
  return (
    <>
      <Header lang={lang} path="delete-account/" />
      <main id="main">
        <PageBanner lang={lang} title={t.title} lead={t.intro} short />
        <div className="wrap grid gap-s40 pb-section pt-s32">
          <section className="rounded-card bg-primary-soft p-s20 md:p-s24" aria-labelledby="before-title">
            <h2 id="before-title" className="display text-web-xl text-ink">
              {t.before.title}
            </h2>
            <ul className="mt-s8 list-disc space-y-s4 ps-s20">
              {t.before.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <div className="grid gap-s40 lg:grid-cols-2 lg:gap-s64">
            <section aria-labelledby="app-title">
              <h2 id="app-title" className="display text-web-3xl text-ink">
                {t.app.title}
              </h2>
              <ol className="mt-s16 divide-y divide-border-strong border-y border-border-strong">
                {t.app.steps.map((step, i) => (
                  <li key={step} className="flex items-baseline gap-s16 py-s16 md:text-web-lg">
                    <span aria-hidden className="display w-s20 shrink-0 text-web-2xl text-primary">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="mt-s12 text-web-sm text-ink-2">{t.app.note}</p>
            </section>
            <div className="grid content-start gap-s32">
              <section aria-labelledby="web-title">
                <h2 id="web-title" className="display text-web-3xl text-ink">
                  {t.web.title}
                </h2>
                <p className="mt-s12 text-ink-2 md:text-web-lg">{t.web.text}</p>
                <Link className="action-primary mt-s16" href={url(lang, "account/")}>
                  {t.web.action}
                  <Forward />
                </Link>
              </section>
              <section className="border-t border-border-strong pt-s32" aria-labelledby="mail-title">
                <h2 id="mail-title" className="display text-web-3xl text-ink">
                  {t.mail.title}
                </h2>
                <p className="mt-s12 text-ink-2 md:text-web-lg">{t.mail.text}</p>
                <Link className="action-outline mt-s16" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t.mail.subject)}`}>
                  <bdi dir="ltr">{CONTACT_EMAIL}</bdi>
                </Link>
              </section>
            </div>
          </div>

          <div className="grid gap-s16 md:grid-cols-2">
            {([t.gone, t.kept] as const).map((part, i) => (
              <section key={part.title} className="rounded-card border border-border-strong p-s20 md:p-s32" aria-label={part.title}>
                <h2 className="display text-web-2xl text-ink">{part.title}</h2>
                <ul className="mt-s16 grid gap-s12">
                  {part.items.map((item) => (
                    <li key={item} className="flex items-start gap-s12">
                      <span aria-hidden className="mt-s4 shrink-0 text-primary">
                        {i ? <CheckIcon size={20} /> : <TrashIcon size={20} />}
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                {"more" in part && (
                  <Link className="action-link mt-s12" href={url(lang, "privacy/")}>
                    {part.more}
                  </Link>
                )}
              </section>
            ))}
          </div>
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
