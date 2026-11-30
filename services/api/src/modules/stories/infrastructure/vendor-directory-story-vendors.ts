import { Injectable } from '@nestjs/common';
import { VendorDirectory } from '@modules/vendors';
import type { StoryVendors } from '../domain/ports/story-vendors.port';
import type { StoryVendorCard } from '../domain/story-vendor-card.type';

/** The stories module's view of stores, through the vendors module's VendorDirectory. */
@Injectable()
export class VendorDirectoryStoryVendors implements StoryVendors {
  constructor(private readonly directory: VendorDirectory) {}

  cardsOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, StoryVendorCard>> {
    return ids.length === 0
      ? Promise.resolve(new Map())
      : this.directory.cardsOf(ids);
  }
}
