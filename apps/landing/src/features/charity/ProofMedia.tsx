"use client";
import { useState } from "react";
import { formatNumber } from "@jazlah/ui/format";
import { CalendarCheckIcon, MapPinIcon, UserIcon } from "@jazlah/icons";
import { text } from "@/catalog";
import { charityCopy } from "@/content/charity";
import { formatRiyadhDate } from "@/features/shared/display";
import type { Locale } from "@/site";
import {
  charityBatchTitle,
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
    <div className="grid grid-cols-1 gap-s16">
      {hasMeta && (
        <dl className="flex flex-wrap gap-x-s20 gap-y-s8 text-web-sm text-ink-2">
          {sacrifice.slaughteredAt !== null && (
            <div className="flex items-center gap-s8">
              <dt className="flex items-center gap-s8">
                <CalendarCheckIcon aria-hidden size={18} className="shrink-0 text-primary" />
                {t.proof.slaughteredOn}
              </dt>
              <dd className="font-semibold text-ink">
                {formatRiyadhDate(lang, sacrifice.slaughteredAt)}
              </dd>
            </div>
          )}
          {area !== "" && (
            <div className="flex items-center gap-s8">
              <dt className="flex items-center gap-s8">
                <MapPinIcon aria-hidden size={18} className="shrink-0 text-primary" />
                {t.proof.distributedIn}
              </dt>
              <dd className="font-semibold text-ink">{area}</dd>
            </div>
          )}
          {sacrifice.familiesServed !== null && (
            <div className="flex items-center gap-s8">
              <dt className="flex items-center gap-s8">
                <UserIcon aria-hidden size={18} className="shrink-0 text-primary" />
                {t.proof.familiesServed}
              </dt>
              <dd className="font-semibold text-ink">
                {formatNumber(sacrifice.familiesServed)}
              </dd>
            </div>
          )}
        </dl>
      )}

      {photos.length > 0 && (
        <div className="grid grid-cols-1 gap-s8">
          <p className="text-web-sm font-semibold text-ink">
            {t.proof.photosHeading}
          </p>
          <div
            className={
              compact
                ? "grid grid-cols-1 gap-s12 sm:grid-cols-2"
                : "grid grid-cols-1 gap-s12 sm:grid-cols-2 lg:grid-cols-3"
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
        <div className="grid grid-cols-1 gap-s8">
          <p className="text-web-sm font-semibold text-ink">
            {t.proof.videosHeading}
          </p>
          <div className="grid grid-cols-1 gap-s12 sm:grid-cols-2">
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
