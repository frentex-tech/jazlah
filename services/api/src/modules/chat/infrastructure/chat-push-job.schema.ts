import { z } from 'zod';

/** The chat push job's payload, checked as it comes off the queue. */
export const CHAT_PUSH_JOB_SCHEMA = z.object({ messageId: z.uuid() });
