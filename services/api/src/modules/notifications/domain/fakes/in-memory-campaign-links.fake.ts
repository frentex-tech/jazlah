import type { CampaignLink } from '../campaign-link.type';
import type { CampaignLinks } from '../ports/campaign-links.port';

/** CampaignLinks on a set of `kind:id` keys (unit tests only); empty means every link exists. */
export class InMemoryCampaignLinks implements CampaignLinks {
  known = new Set<string>();

  exists(link: CampaignLink): Promise<boolean> {
    return Promise.resolve(
      this.known.size === 0 || this.known.has(`${link.kind}:${link.id}`),
    );
  }
}
