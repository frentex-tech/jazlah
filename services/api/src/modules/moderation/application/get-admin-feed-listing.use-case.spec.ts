import { ErrorCode } from '@common/errors/error-code.enum';
import { codeOf } from './code-of.fake';
import { GetAdminFeedListingUseCase } from './get-admin-feed-listing.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('shows a listing with its reports (conversation ones included) and remove; a removed one offers restore', async () => {
  const kit = moderationTestKit();
  kit.listing('listing-1', 'active');
  await kit.report('buyer-1', 'listing', 'listing-1');
  await kit.report('buyer-1', 'conversation', 'conversation-1');
  const useCase = new GetAdminFeedListingUseCase(kit.queries, kit.reports);
  const view = await useCase.execute('listing-1');
  expect(view).toMatchObject({ openReports: 2, allowedActions: ['remove'] });
  expect(view.reports.map((r) => r.targetType).sort()).toEqual([
    'conversation',
    'listing',
  ]);
  kit.listing('listing-9', 'removed');
  expect((await useCase.execute('listing-9')).allowedActions).toEqual([
    'restore',
  ]);
  expect(await codeOf(useCase.execute('none'))).toEqual([
    ErrorCode.NOT_FOUND,
    undefined,
  ]);
});
