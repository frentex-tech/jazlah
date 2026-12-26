import type { PostAction } from './post-action.type';

/** A post's admin `allowedActions` (contract §5.3): `restore` while `removed`, none once `deleted`, else `remove`. */
export function allowedPostActions(status: string): PostAction[] {
  if (status === 'deleted') return [];
  return status === 'removed' ? ['restore'] : ['remove'];
}
