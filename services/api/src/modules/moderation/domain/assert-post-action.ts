import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { allowedPostActions } from './allowed-post-actions';
import type { PostAction } from './post-action.type';

/** LISTING_ACTION_NOT_ALLOWED `{ status, action }` when `action` isn't allowed on a post in `status` (contract §5.3). */
export function assertPostAction(status: string, action: PostAction): void {
  if (!allowedPostActions(status).includes(action))
    throw new AppError(ErrorCode.LISTING_ACTION_NOT_ALLOWED, {
      details: { status, action },
    });
}
