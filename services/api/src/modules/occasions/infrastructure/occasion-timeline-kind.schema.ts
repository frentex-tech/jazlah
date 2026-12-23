import { z } from 'zod';
import { OCCASION_TIMELINE_KINDS } from '../domain/occasion-timeline-kinds.constants';

/** An occasion event's `kind`, free text read back through this schema (R21). */
export const OCCASION_TIMELINE_KIND_SCHEMA = z.enum(OCCASION_TIMELINE_KINDS);
