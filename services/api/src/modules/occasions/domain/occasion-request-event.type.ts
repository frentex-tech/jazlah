import type { OccasionActorType } from './occasion-actor-type.type';
import type { OccasionTimelineKind } from './occasion-timeline-kind.type';

/** A row of the request's timeline, oldest first. */
export type OccasionRequestEvent = Readonly<{
  id: string;
  kind: OccasionTimelineKind;
  actorType: OccasionActorType;
  actorId: string | null;
  note: string | null;
  createdAt: Date;
}>;
