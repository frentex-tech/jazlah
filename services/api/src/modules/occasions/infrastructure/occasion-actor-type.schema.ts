import { z } from 'zod';
import { OCCASION_ACTOR_TYPES } from '../domain/occasion-actor-types.constants';

/** An occasion event's `actor_type`, free text read back through this schema (R21). */
export const OCCASION_ACTOR_TYPE_SCHEMA = z.enum(OCCASION_ACTOR_TYPES);
