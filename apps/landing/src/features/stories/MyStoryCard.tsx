import type { components } from "@jazlah/api-client";
import { Badge, Card } from "@jazlah/ui";
import { formatNumber } from "@jazlah/ui/format";
import { storiesCopy } from "@/content/stories";
import { formatRiyadhDate } from "@/features/shared/display";
import type { Locale } from "@/site";
import { StoryMedia } from "./StoryViewer";

export type CustomerStory = components["schemas"]["StoryResponseDto"];

const TONE = {
  approved: "success",
  pending: "warning",
  rejected: "danger",
  hidden: "neutral",
  expired: "neutral",
} as const;

export function MyStoryCard({ lang, story }: { lang: Locale; story: CustomerStory }) {
  const t = storiesCopy[lang];
  const state = story.status === "approved" && story.isExpired ? "expired" : story.status;
  return (
    <Card>
      <div className="flex items-start gap-s12">
        <div className="relative aspect-portrait w-s80 shrink-0 overflow-hidden rounded-control bg-surface-muted">
          <StoryMedia story={story} />
        </div>
        <div className="grid min-w-0 flex-1 gap-s6 text-web-sm">
          <div className="flex flex-wrap items-center gap-s8">
            <Badge tone={TONE[state]}>{t.statuses[state]}</Badge>
            <span className="text-ink-2">{formatRiyadhDate(lang, story.createdAt)}</span>
          </div>
          {story.orderNumber && (
            <p className="font-medium">
              {t.orderLabel} <bdi>{story.orderNumber}</bdi>
            </p>
          )}
          {story.caption && (
            <p className="line-clamp-2 text-ink-2">
              <bdi>{story.caption}</bdi>
            </p>
          )}
          {story.rejectionReason && (
            <p className="font-medium text-danger">
              {t.rejectionReasonLabel}: <bdi>{story.rejectionReason}</bdi>
            </p>
          )}
          {story.status === "approved" && (
            <p className="text-ink-2">
              {t.viewsLabel}: {formatNumber(story.viewCount)}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
