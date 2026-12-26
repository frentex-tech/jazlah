import type { POST_REMOVAL_REASONS } from './post-removal-reasons.constants';

export type PostRemovalReason = (typeof POST_REMOVAL_REASONS)[number];
