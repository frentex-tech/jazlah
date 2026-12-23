import type { OccasionActorType } from './occasion-actor-type.type';
import type { OccasionTimelineKind } from './occasion-timeline-kind.type';

/** A timeline row to append. */
export type NewOccasionRequestEvent = Readonly<{
  kind: OccasionTimelineKind;
  actorType: OccasionActorType;
  /** Null for the system. */
  actorId: string | null;
  note: string | null;
  at: Date;
}>;
