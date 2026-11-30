import type { StoryMedia } from '../domain/ports/story-media.port';
import type { StoryVendors } from '../domain/ports/story-vendors.port';
import type { StoryView } from '../domain/story-view.type';
import type { Story } from '../domain/story.type';

/** The stories with their files' URLs and their stores (name, logo URL): two reads, whatever the count. */
export async function withLinks(
  stories: readonly Story[],
  media: StoryMedia,
  vendors: StoryVendors,
): Promise<StoryView[]> {
  const cards = await vendors.cardsOf(stories.map((story) => story.vendorId));
  const urls = await media.publicUrls([
    ...stories.map((story) => story.mediaId),
    ...[...cards.values()].flatMap((card) =>
      card.logoMediaId === null ? [] : [card.logoMediaId],
    ),
  ]);
  return stories.map((story) => {
    const card = cards.get(story.vendorId);
    return {
      story,
      mediaUrl: urls.get(story.mediaId) ?? null,
      vendor:
        card === undefined
          ? null
          : {
              id: story.vendorId,
              name: card.name,
              logoUrl:
                card.logoMediaId === null
                  ? null
                  : (urls.get(card.logoMediaId) ?? null),
            },
    };
  });
}
