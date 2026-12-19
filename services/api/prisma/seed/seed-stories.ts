import { SEED_STORIES } from './data/stories.constants';
import { ensureSeedFile } from './ensure-seed-file';
import { pickId } from './pick-id';
import { readSeedPhoto } from './read-seed-photo';
import type { SeedContext } from './seed-context.type';
import { seedId } from './seed-id';
import { seedTime } from './seed-time';

/**
 * The demo pickup stories (`SEED_STORIES`): each a design photo, a `stories.media` file
 * of the development customer (ensureSeedFile), and an approved story with no order, published
 * until 2099 so the demo feed never empties
 * (seeded stories link no order, not even the demo orders; `stories.order_id` is null only for these), inserted only
 * when its id is free (`createMany` with `skipDuplicates`): one an admin rejected stays
 * rejected. The first in the list is the newest. Call outside any transaction (it calls
 * the storage).
 */
/** shortcut: demo stories stay in the feed for good (the real ones last the visibility hours); reseed if that ever matters. */
const DEMO_EXPIRY = new Date('2099-01-01T00:00:00.000Z');

export async function seedStories(
  context: SeedContext,
  vendorIds: ReadonlyMap<string, string>,
  customerId: string,
  adminId: string,
): Promise<void> {
  const { db, tally } = context;
  for (const [index, story] of SEED_STORIES.entries()) {
    const mediaId = seedId(`media:story:${story.key}`);
    await ensureSeedFile(context, {
      id: mediaId,
      purpose: 'stories.media',
      contentType: 'image/jpeg',
      bytes: readSeedPhoto(story.photo),
      ownerId: customerId,
      fileName: `story-${story.key}.jpg`,
    });
    const createdAt = seedTime(400 - index);
    const { count } = await db.client.story.createMany({
      data: [
        {
          id: seedId(`story:${story.key}`),
          userId: customerId,
          orderId: null,
          orderNumber: null,
          vendorId: pickId(vendorIds, story.vendor, 'vendor'),
          mediaId,
          mediaKind: 'photo',
          authorName: story.authorName,
          caption: story.caption,
          status: 'approved',
          reviewedBy: adminId,
          reviewedAt: createdAt,
          publishedAt: createdAt,
          expiresAt: DEMO_EXPIRY,
          createdAt,
        },
      ],
      skipDuplicates: true,
    });
    tally.one('stories', count === 1);
  }
}
