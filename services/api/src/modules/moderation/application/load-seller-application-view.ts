import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { allowedApplicationActions } from '../domain/allowed-application-actions';
import type { FeedSellerApplications } from '../domain/ports/feed-seller-applications.port';
import type { AdminSellerApplicationView } from './admin-seller-application-view.type';

/** A seller application's admin detail (contract §5.2); NOT_FOUND for none. */
export async function loadSellerApplicationView(
  applications: Pick<FeedSellerApplications, 'find'>,
  id: string,
): Promise<AdminSellerApplicationView> {
  const application = await applications.find(id);
  if (application === null) throw new AppError(ErrorCode.NOT_FOUND);
  return {
    application,
    allowedActions: allowedApplicationActions(application.status),
  };
}
