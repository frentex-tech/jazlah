"use client";
import { Button, Card, EmptyState, ErrorState, Link, Skeleton } from "@jazlah/ui";
import { WarningCircleIcon } from "@jazlah/icons";
import { text } from "@/catalog";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { occasionsCopy } from "@/content/occasions";
import { useMe } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { loadErrorText } from "@/features/shared/display";
import { url, type Locale } from "@/site";
import { useOccasionRequests, useOccasionTypes } from "./api";

export function OccasionsHub({ lang }: { lang: Locale }) {
  return (
    <FeatureGate name="occasions" lang={lang}>
      <OccasionsHubInner lang={lang} />
    </FeatureGate>
  );
}

function OccasionsHubInner({ lang }: { lang: Locale }) {
  const t = occasionsCopy[lang];
  const me = useMe();
  const types = useOccasionTypes(true);
  const myRequests = useOccasionRequests(Boolean(me.data), 1);

  const hasRequests = Boolean(me.data && myRequests.items.length > 0);

  return (
    <div className="grid gap-s32">
      <section className="grid gap-s16 border-b border-border pb-s28">
        <div className="grid gap-s12">
          <h1 className="display text-web-4xl text-ink">{t.hub.title}</h1>
          <p className="text-web-base leading-relaxed text-ink-2">{t.hub.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-s12">
          <Link href={url(lang, "occasions/new/")} className={BUTTON}>
            {t.hub.startCta}
          </Link>
          {hasRequests && (
            <Link href={url(lang, "occasions/requests/")} className={BUTTON_QUIET}>
              {t.hub.myRequestsCta}
            </Link>
          )}
        </div>
      </section>

      <section aria-labelledby="occasion-types-heading" className="grid gap-s16">
        <h2 id="occasion-types-heading" className="display text-web-2xl text-ink">
          {t.hub.typesTitle}
        </h2>
        {types.isPending ? (
          <div className="grid gap-s12 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            <Skeleton />
            <Skeleton />
            <Skeleton />
          </div>
        ) : types.isError && !types.data ? (
          <Card>
            <ErrorState
              icon={<WarningCircleIcon size={36} />}
              title={t.errors.title}
              description={loadErrorText(t.errors, types.error)}
              action={
                <Button className={BUTTON_QUIET} onClick={() => void types.refetch()}>
                  {t.errors.retry}
                </Button>
              }
            />
          </Card>
        ) : !types.data?.items.length ? (
          <Card>
            <EmptyState
              icon={<WarningCircleIcon size={36} />}
              title={t.hub.typesEmpty}
              description={t.hub.typesEmpty}
            />
          </Card>
        ) : (
          <div className="grid gap-s12 sm:grid-cols-2 lg:grid-cols-3">
            {types.data.items.map((item) => (
              <Link
                key={item.id}
                href={`${url(lang, "occasions/new/")}?type=${encodeURIComponent(item.id)}`}
                className="block rounded-card border border-border bg-surface p-s20 transition-colors hover:border-primary"
              >
                <div className="grid gap-s8">
                  <h3 className="display text-web-lg text-ink">
                    {text(item.name, lang)}
                  </h3>
                  {item.description && (
                    <p className="text-web-sm text-ink-2">
                      {text(item.description, lang)}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="occasion-how-heading" className="grid gap-s16">
        <h2 id="occasion-how-heading" className="display text-web-2xl text-ink">
          {t.hub.howTitle}
        </h2>
        <ol className="grid gap-s16 border-s-2 border-border ps-s20">
          {t.hub.steps.map((step, idx) => (
            <li key={step.title} className="grid gap-s4">
              <div className="flex items-baseline gap-s12">
                <span className="display text-web-lg font-bold text-primary">
                  {idx + 1}.
                </span>
                <h3 className="display text-web-lg text-ink">{step.title}</h3>
              </div>
              <p className="ps-s24 text-web-sm leading-relaxed text-ink-2">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
