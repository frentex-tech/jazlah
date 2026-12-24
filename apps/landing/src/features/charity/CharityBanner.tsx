"use client";
import { Link, PriceTag } from "@jazlah/ui";
import { Forward } from "@/components/SectionHeader";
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

  const { totalShares, remainingShares } = featured;

  return (
    <section className="wrap pb-section" aria-labelledby="home-charity-banner-title">
      <div className="charity-band inverse">
        <img src="/images/herd.webp" alt="" loading="lazy" className="charity-photo" />
        <div className="flex flex-col items-start justify-center p-s24 md:p-s40">
          <h2 id="home-charity-banner-title" className="display text-web-4xl text-dune">
            {t.banner.title}
          </h2>
          <p className="mt-s12 max-w-s52ch text-white/90 md:text-web-lg">{t.banner.body}</p>
          {/* One mark a share: the filled ones are taken, the open ones are still waiting for someone. */}
          {totalShares <= 20 && (
            <span aria-hidden className="mt-s24 flex w-full max-w-profile gap-s4">
              {Array.from({ length: totalShares }, (_, i) => (
                <span key={i} className="share-mark" data-taken={i < totalShares - remainingShares} />
              ))}
            </span>
          )}
          <p className="mt-s12 font-semibold">
            {t.banner.openSummary(batchTitle, remainingShares, totalShares)}
          </p>
          <p className="mt-s4">
            {t.detail.pricePerShareLabel}{" "}
            <strong><PriceTag lang={lang} halalas={featured.priceHalalasPerShare} /></strong>
          </p>
          <Link href={url(lang, "charity/")} className="action-gold mt-s24 w-full sm:w-auto">
            {t.banner.cta}
            <Forward />
          </Link>
        </div>
      </div>
    </section>
  );
}
