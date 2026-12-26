import type { Provider, Type } from '@nestjs/common';

/** One area of the feed module (sellers, listings, buy requests, jobs), kept in its own file so each area changes alone. */
export interface FeedModuleParts {
  controllers: Type[];
  providers: Provider[];
}
