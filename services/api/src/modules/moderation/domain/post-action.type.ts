import type { POST_ACTIONS } from './post-actions.constants';

export type PostAction = (typeof POST_ACTIONS)[number];
