"use client";
import { useState } from "react";
import { CalendarCheckIcon, MapPinIcon, UserIcon } from "@jazlah/icons";
import { text } from "@/catalog";
import { charityCopy } from "@/content/charity";
import type { Locale } from "@/site";
import {
  charityBatchTitle,
  formatSlaughterDate,
  type CharitySacrifice,
} from "./helpers";

function ProofPhoto({
  url,
  alt,
  fallback,
}: {
  url: string;
  alt: string;
  fallback: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-control border border-border bg-bg p-s16 text-center text-web-sm text-ink-2">
        {fallback}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="aspect-video w-full rounded-control border border-border object-cover"
    />
  );
}

export function ProofMedia({
  lang,
  sacrifice,
  compact = false,
}: {
  lang: Locale;
  sacrifice: CharitySacrifice;
  compact?: boolean;
}) {
  const t = charityCopy[lang];
  const batchTitle = charityBatchTitle(lang, sacrifice);
  const area = text(sacrifice.distributionArea, lang);
  const photos = sacrifice.proof.filter((item) => item.kind === "photo");
  const videos = sacrifice.proof.filter((item) => item.kind === "video");

  const hasMeta =
    sacrifice.slaughteredAt !== null ||
    area !== "" ||
    sacrifice.familiesServed !== null;

  return (
    <div className="grid gap-s16">
      {hasMeta && (
        <dl className="flex flex-wrap gap-x-s20 gap-y-s8 text-web-sm text-ink-2">
          {sacrifice.slaughteredAt !== null && (
            <div className="flex items-center gap-s8">
              <dt className="sr-only">{t.proof.slaughteredOn("")}</dt>
              <CalendarCheckIcon aria-hidden size={18} className="shrink-0 text-primary" />
              <dd>
                {t.proof.slaughteredOn(
                  formatSlaughterDate(lang, sacrifice.slaughteredAt),
                )}
              </dd>
            </div>
          )}
          {area !== "" && (
            <div className="flex items-center gap-s8">
              <dt className="sr-only">{t.proof.distributedIn("")}</dt>
              <MapPinIcon aria-hidden size={18} className="shrink-0 text-primary" />
              <dd>{t.proof.distributedIn(area)}</dd>
            </div>
          )}
          {sacrifice.familiesServed !== null && (
            <div className="flex items-center gap-s8">
              <dt className="sr-only">{t.stats.families}</dt>
              <UserIcon aria-hidden size={18} className="shrink-0 text-primary" />
              <dd>{t.proof.familiesServed(sacrifice.familiesServed)}</dd>
            </div>
          )}
        </dl>
      )}

      {photos.length > 0 && (
        <div className="grid gap-s8">
          <p className="text-web-sm font-semibold text-ink">
            {t.proof.photosHeading}
          </p>
          <div
            className={
              compact
                ? "grid gap-s12 sm:grid-cols-2"
                : "grid gap-s12 sm:grid-cols-2 lg:grid-cols-3"
            }
          >
            {photos.map((photo, index) => (
              <ProofPhoto
                key={`${photo.url}-${index}`}
                url={photo.url}
                alt={t.proof.photoAlt(batchTitle, index + 1)}
                fallback={t.proof.photoUnavailable}
              />
            ))}
          </div>
        </div>
      )}

      {videos.length > 0 && (
        <div className="grid gap-s8">
          <p className="text-web-sm font-semibold text-ink">
            {t.proof.videosHeading}
          </p>
          <div
            className={
              compact
                ? "grid gap-s12 sm:grid-cols-2"
                : "grid gap-s12 sm:grid-cols-2"
            }
          >
            {videos.map((video, index) => (
              <video
                key={`${video.url}-${index}`}
                controls
                preload="metadata"
                playsInline
                aria-label={t.proof.videoLabel(batchTitle, index + 1)}
                className="aspect-video w-full rounded-control border border-border bg-ink"
              >
                <source src={video.url} />
              </video>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
