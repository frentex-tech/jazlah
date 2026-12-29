import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { ListVendorReservedAnimalsUseCase } from './list-vendor-reserved-animals.use-case';
import {
  KIT,
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

describe('ListVendorReservedAnimalsUseCase', () => {
  it('pages the vendor’s animals newest first, by status and booking, with the customer', async () => {
    const kit = reservedAnimalsKit();
    const first = await seedAnimal(kit.animals);
    const paid = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'deposit_paid',
      registeredAt: new Date('2026-12-28T10:00:00.000Z'),
    }));
    await seedAnimal(kit.animals, (a) => ({ ...a, vendorId: KIT.otherVendor }));
    const useCase = new ListVendorReservedAnimalsUseCase(
      kit.animals,
      kit.views,
      kit.schedule,
    );

    const page = await useCase.execute({
      vendorId: KIT.vendor,
      status: null,
      bookingId: KIT.booking,
      page: { cursor: null, limit: 1 },
    });
    expect(page.items.map((v) => v.animal.id)).toEqual([paid.id]);
    expect(page.items[0]?.customer?.name).toBe('Test Customer');
    expect(page.items[0]?.allowedActions).toEqual([]);
    const next = await useCase.execute({
      vendorId: KIT.vendor,
      status: null,
      bookingId: null,
      page: { cursor: page.nextCursor, limit: 1 },
    });
    expect(next.items.map((v) => v.animal.id)).toEqual([first.id]);

    const reserved = await useCase.execute({
      vendorId: KIT.vendor,
      status: 'reserved',
      bookingId: null,
      page: { cursor: null, limit: 20 },
    });
    expect(reserved.items.map((v) => v.animal.id)).toEqual([first.id]);
  });

  it('answers VISITS_NOT_ENABLED while the vendor’s visits are off', async () => {
    const kit = reservedAnimalsKit();
    await kit.schedule.updateVendor(KIT.vendor, { visitsEnabled: false });
    const useCase = new ListVendorReservedAnimalsUseCase(
      kit.animals,
      kit.views,
      kit.schedule,
    );
    await expect(
      useCase.execute({
        vendorId: KIT.vendor,
        status: null,
        bookingId: null,
        page: { cursor: null, limit: 20 },
      }),
    ).rejects.toMatchObject(new AppError(ErrorCode.VISITS_NOT_ENABLED));
  });
});
