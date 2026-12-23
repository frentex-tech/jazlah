"use client";
import { Card, Link, PriceTag } from "@jazlah/ui";
import { HandHeartIcon } from "@jazlah/icons";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { charityCopy } from "@/content/charity";
import { useFeature } from "@/features/settings/useFeatures";
import { url, type Locale } from "@/site";
import { useCharitySacrifices } from "./api";
import { charityBatchTitle } from "./helpers";

export function CharityBanner({ lang }: { lang: Locale }) {
  const charityOn = useFeature("charity") === true;
  const openQuery = useCharitySacrifices("open", {
    enabled: charityOn,
    limit: 3,
  });

  if (!charityOn) return null;
  const openBatches = openQuery.items.filter(
    (item) => item.status === "open" && item.remainingShares > 0,
  );
  if (openBatches.length === 0) return null;

  const t = charityCopy[lang];
  const featured = openBatches[0];
  const batchTitle = charityBatchTitle(lang, featured);

  return (
    <section
      className="wrap py-s32"
      aria-labelledby="home-charity-banner-title"
    >
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-s20">
          <div className="flex min-w-0 flex-1 items-start gap-s16">
            <span
              aria-hidden="true"
              className="grid size-s48 shrink-0 place-items-center rounded-full bg-bg text-primary"
            >
              <HandHeartIcon size={24} />
            </span>
            <div className="min-w-0">
              <h2
                id="home-charity-banner-title"
                className="display text-web-2xl text-ink"
              >
                {t.banner.title}
              </h2>
              <p className="mt-s4 max-w-s70ch text-web-sm text-ink-2">
                {t.banner.body}
              </p>
              <p className="mt-s8 text-web-sm font-medium text-ink">
                {t.banner.openSummary(
                  batchTitle,
                  featured.remainingShares,
                  featured.totalShares,
                )}{" "}
                ·{" "}
                <PriceTag
                  lang={lang}
                  halalas={featured.priceHalalasPerShare}
                />
              </p>
            </div>
          </div>
          <Link href={url(lang, "charity/")} className={BUTTON_QUIET}>
            {t.banner.cta}
          </Link>
        </div>
      </Card>
    </section>
  );
}
