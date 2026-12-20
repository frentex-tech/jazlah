import { STORY_STATUSES } from './story-statuses.constants';

/** The admin list's tabs: each state, `approved` meaning still showing, and `expired` the approved ones past their end. */
export const ADMIN_STORY_FILTERS = [...STORY_STATUSES, 'expired'] as const;
