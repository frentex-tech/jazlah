import type { OccasionRequest } from '../occasion-request.type';
import type { OccasionNotices } from '../ports/occasion-notices.port';

/** OccasionNotices that records what was sent (unit tests only). */
export class RecordedOccasionNotices implements OccasionNotices {
  readonly sent: Readonly<{
    kind: 'occasion_quoted' | 'occasion_rejected' | 'occasion_expired';
    requestId: string;
  }>[] = [];

  quoted(request: OccasionRequest): Promise<void> {
    this.sent.push({ kind: 'occasion_quoted', requestId: request.id });
    return Promise.resolve();
  }

  rejected(request: OccasionRequest): Promise<void> {
    this.sent.push({ kind: 'occasion_rejected', requestId: request.id });
    return Promise.resolve();
  }

  expired(request: OccasionRequest): Promise<void> {
    this.sent.push({ kind: 'occasion_expired', requestId: request.id });
    return Promise.resolve();
  }
}
