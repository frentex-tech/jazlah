import { ErrorCode } from '@common/errors/error-code.enum';
import { codeOf } from './code-of.fake';
import { GetAdminFeedBuyRequestUseCase } from './get-admin-feed-buy-request.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('shows a buy request with its reports and remove, and NOT_FOUND for none', async () => {
  const kit = moderationTestKit();
  kit.buyRequest('request-1', 'open');
  await kit.report('buyer-1', 'buy_request', 'request-1');
  const useCase = new GetAdminFeedBuyRequestUseCase(kit.queries, kit.reports);
  expect(await useCase.execute('request-1')).toMatchObject({
    openReports: 1,
    reports: [{ targetType: 'buy_request' }],
    allowedActions: ['remove'],
  });
  expect(await codeOf(useCase.execute('none'))).toEqual([
    ErrorCode.NOT_FOUND,
    undefined,
  ]);
});
