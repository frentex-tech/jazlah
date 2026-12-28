import type { VisitFarmInstructions } from './visit-farm-instructions.type';

/** A farm in a write: `instructions` left out stays as it is, null clears them. */
export type VisitFarmChange = Readonly<{
  latitude: number;
  longitude: number;
  address: string | null;
  instructions?: VisitFarmInstructions | null;
}>;
