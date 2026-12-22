import type { MetadataRoute } from 'next';
import { buildRobots, isIndexingEnabled } from '@/seo-builders';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  return buildRobots(isIndexingEnabled());
}
