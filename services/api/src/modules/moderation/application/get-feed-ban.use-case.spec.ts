import { ErrorCode } from '@common/errors/error-code.enum';
import { codeOf } from './code-of.fake';
import { GetFeedBanUseCase } from './get-feed-ban.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('answers a customer’s ban state, and NOT_FOUND for anyone else', async () => {
  const kit = moderationTestKit();
  const useCase = new GetFeedBanUseCase(kit.bans);
  expect(await useCase.execute('seller-1')).toMatchObject({
    id: 'seller-1',
    feedBanned: false,
    bannedBy: null,
  });
  expect(await codeOf(useCase.execute('admin-1'))).toEqual([
    ErrorCode.NOT_FOUND,
    undefined,
  ]);
});
