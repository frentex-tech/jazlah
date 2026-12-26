import { z } from 'zod';
import type { ModerationSubjectType } from '../domain/moderation-subject-type.type';

/** A step's `subject_type`, free text read back through this schema (R21). */
export const MODERATION_SUBJECT_TYPE_SCHEMA = z.enum([
  'feed_seller_application',
  'feed_listing',
  'feed_buy_request',
  'user',
  'feed_report',
] as const satisfies readonly ModerationSubjectType[]);
