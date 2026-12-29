import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { adminOccasionTestKit } from './admin-occasion-test-kit.fake';
import { GetAdminOccasionUseCase } from './get-admin-occasion.use-case';

function setup() {
  const kit = adminOccasionTestKit();
  const useCase = new GetAdminOccasionUseCase(
    kit.requests,
    kit.notices,
    kit.pickupPoints,
    kit.names,
    kit.customers,
    kit.transactions,
    kit.clock,
    kit.orders,
    kit.desk,
    kit.operations,
    kit.linkedAnimals,
    kit.linkedAnimals,
  );
  return { kit, useCase };
}

it('answers any customer’s request with its customer and the timeline’s names', async () => {
  const { kit, useCase } = setup();
  const request = await kit.open(8);
  const view = await useCase.execute(request.id);
  expect(view.request.id).toBe(request.id);
  expect(view.customer).toEqual({
    id: 'customer-1',
    name: 'خالد',
    phone: '+966500000001',
  });
  expect(view.actorNames.get('customer-1')).toBe('خالد');
  expect(view.pickupPoint).toBeNull();
  expect(view.now).toEqual(kit.clock.now());
});

it('expires a quote that ran out on read, and refuses an unknown id with NOT_FOUND', async () => {
  const { kit, useCase } = setup();
  const request = await kit.open(2);
  kit.clock.set(new Date('2027-01-06T09:00:00.000Z'));
  expect((await useCase.execute(request.id)).request.status).toBe('expired');
  expect(kit.notices.sent).toHaveLength(1);
  await expect(useCase.execute('none')).rejects.toEqual(
    new AppError(ErrorCode.NOT_FOUND),
  );
});
