import { linkedAnimal } from '../domain/fakes/linked-animal.fake';
import type { OccasionRequest } from '../domain/occasion-request.type';
import { adminOccasionTestKit } from './admin-occasion-test-kit.fake';
import { ListLinkableOccasionRequestsUseCase } from './list-linkable-occasion-requests.use-case';
import { LockOccasionRequestForLinkUseCase } from './lock-occasion-request-for-link.use-case';

function setup() {
  const kit = adminOccasionTestKit();
  const open = async (status: OccasionRequest['status'], cooked = false) => {
    const opened = await kit.open(2);
    const request: OccasionRequest = {
      ...opened,
      status,
      lines: opened.lines.map((line) => ({
        ...line,
        cookDishId: cooked ? 'dish-1' : null,
      })),
    };
    kit.requests.requests = kit.requests.requests.map((r) =>
      r.id === request.id ? request : r,
    );
    return request;
  };
  return {
    kit,
    open,
    lock: new LockOccasionRequestForLinkUseCase(
      kit.requests,
      kit.linkedAnimals,
    ),
    linkable: new ListLinkableOccasionRequestsUseCase(
      kit.requests,
      kit.linkedAnimals,
    ),
  };
}

describe('LockOccasionRequestForLinkUseCase and ListLinkableOccasionRequestsUseCase', () => {
  it('takes an animal only on a raw needs_quote request with none linked: occasion_not_open, occasion_cooked, occasion_has_animal', async () => {
    const { kit, open, lock } = setup();
    const raw = await open('needs_quote');
    const cooked = await open('needs_quote', true);
    const quoted = await open('quoted');
    const taken = await open('needs_quote');
    kit.linkedAnimals.animals.set(taken.id, linkedAnimal(50_000, 0));

    expect(await lock.execute('customer-1', raw.id)).toBeNull();
    expect(await lock.execute('customer-1', cooked.id)).toBe('occasion_cooked');
    expect(await lock.execute('customer-1', quoted.id)).toBe(
      'occasion_not_open',
    );
    expect(await lock.execute('customer-1', taken.id)).toBe(
      'occasion_has_animal',
    );
  });

  it('offers only the raw needs_quote requests without an animal', async () => {
    const { kit, open, linkable } = setup();
    const raw = await open('needs_quote');
    await open('needs_quote', true);
    const taken = await open('needs_quote');
    kit.linkedAnimals.animals.set(taken.id, linkedAnimal(50_000, 0));

    expect(await linkable.execute('customer-1')).toEqual([raw.id]);
  });
});
