import type { NewOccasionRequestEvent } from './new-occasion-request-event.type';
import type { OccasionRequest } from './occasion-request.type';

/** A request after an action, and the timeline row the action writes: save both (`OccasionRequestRepository.save`). */
export type OccasionRequestTransition = Readonly<{
  request: OccasionRequest;
  event: NewOccasionRequestEvent;
}>;
