import { ErrorCode } from '@common/errors/error-code.enum';
import { codeOf } from './code-of.fake';
import { GetSellerApplicationUseCase } from './get-seller-application.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('shows a pending application with both actions, and NOT_FOUND for none', async () => {
  const kit = moderationTestKit();
  kit.applications.add('application-1', 'buyer-1', kit.clock.now());
  const useCase = new GetSellerApplicationUseCase(kit.applications);
  expect((await useCase.execute('application-1')).allowedActions).toEqual([
    'approve',
    'reject',
  ]);
  expect(await codeOf(useCase.execute('none'))).toEqual([
    ErrorCode.NOT_FOUND,
    undefined,
  ]);
});
