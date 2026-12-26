import { ErrorCode } from '@common/errors/error-code.enum';
import type { DbContext } from '@infra/database/db-context';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import { InMemoryUsersClient } from './in-memory-users-client.fake';
import { UsersService } from './users.service';

const PHONE = '+966512345678';

function build(): { service: UsersService; client: InMemoryUsersClient } {
  const client = new InMemoryUsersClient();
  const service = new UsersService(
    { client } as unknown as DbContext,
    {
      run: <T>(work: () => Promise<T>) => work(),
    } as unknown as TransactionRunner,
  );
  return { service, client };
}

describe('UsersService', () => {
  describe('findOrCreateByPhone', () => {
    it('creates an enabled user on first sight', async () => {
      const { service, client } = build();

      const user = await service.findOrCreateByPhone(PHONE);

      expect(user).toEqual({ id: user.id, phone: PHONE, disabledAt: null });
      expect(client.users).toHaveLength(1);
    });

    it('returns the existing user unchanged', async () => {
      const { service, client } = build();
      const first = await service.findOrCreateByPhone(PHONE);

      const second = await service.findOrCreateByPhone(PHONE);

      expect(second).toEqual(first);
      expect(client.users).toHaveLength(1);
    });
  });

  it('finds a user by id and by phone, or null', async () => {
    const { service } = build();
    const user = await service.findOrCreateByPhone(PHONE);

    expect(await service.findById(user.id)).toEqual(user);
    expect(await service.findByPhone(PHONE)).toEqual(user);
    expect(
      await service.findById('00000000-0000-4000-8000-000000000000'),
    ).toBeNull();
    expect(await service.findByPhone('+966500000000')).toBeNull();
  });

  describe('a deleted account', () => {
    const AT = new Date('2026-11-17T09:00:00.000Z');

    it('becomes a tombstone: no phone, deleted_at set, and deleting again does nothing', async () => {
      const { service, client } = build();
      const user = await service.findOrCreateByPhone(PHONE);

      expect(await service.markDeleted(user.id, AT)).toBe(true);
      expect(await service.markDeleted(user.id, AT)).toBe(false);

      expect(client.users).toEqual([
        { id: user.id, phone: null, disabledAt: null, deletedAt: AT },
      ]);
    });

    it('is not found by id or phone, and cannot be locked', async () => {
      const { service } = build();
      const user = await service.findOrCreateByPhone(PHONE);
      await service.markDeleted(user.id, AT);

      expect(await service.findById(user.id)).toBeNull();
      expect(await service.findByPhone(PHONE)).toBeNull();
      expect(await service.lockForWrite(user.id)).toBeNull();
      expect(await service.lockForShare(user.id)).toBeNull();
    });

    it('frees the phone: the next sign-in creates a new user', async () => {
      const { service, client } = build();
      const old = await service.findOrCreateByPhone(PHONE);
      await service.markDeleted(old.id, AT);

      const fresh = await service.findOrCreateByPhone(PHONE);

      expect(fresh.id).not.toBe(old.id);
      expect(fresh).toEqual({ id: fresh.id, phone: PHONE, disabledAt: null });
      expect(client.users).toHaveLength(2);
    });
  });

  describe('feed sellers', () => {
    it('marks a live user a feed seller once, and finds only sellers among ids', async () => {
      const { service } = build();
      const seller = await service.findOrCreateByPhone(PHONE);
      const other = await service.findOrCreateByPhone('+966512345679');

      expect(await service.feedSellersAmong([seller.id, other.id])).toEqual([]);
      expect(await service.markFeedSeller(seller.id)).toBe(true);
      expect(await service.markFeedSeller(seller.id)).toBe(true);
      expect(await service.feedSellersAmong([seller.id, other.id])).toEqual([
        seller.id,
      ]);
      expect(await service.feedSellersAmong([])).toEqual([]);
    });

    it('leaves a deleted account out, and cannot mark it', async () => {
      const { service } = build();
      const user = await service.findOrCreateByPhone(PHONE);
      await service.markFeedSeller(user.id);
      await service.markDeleted(user.id, new Date('2026-12-25T09:00:00.000Z'));

      expect(await service.feedSellersAmong([user.id])).toEqual([]);
      expect(await service.markFeedSeller(user.id)).toBe(false);
    });
  });

  describe('row locks', () => {
    it('lock a live user for update or for share, and return it', async () => {
      const { service, client } = build();
      const user = await service.findOrCreateByPhone(PHONE);

      expect(await service.lockForWrite(user.id)).toEqual(user);
      expect(await service.lockForShare(user.id)).toEqual(user);

      expect(client.locks).toEqual([
        `FOR UPDATE ${user.id}`,
        `FOR SHARE ${user.id}`,
      ]);
    });

    it('answer null for a user that does not exist', async () => {
      const { service } = build();

      expect(
        await service.lockForWrite('00000000-0000-4000-8000-000000000000'),
      ).toBeNull();
    });
  });

  describe('hasActiveStaffAccess', () => {
    it('is false for a customer, true with any active staff access, false once deactivated', async () => {
      const { service, client } = build();
      const user = await service.findOrCreateByPhone(PHONE);

      expect(await service.hasActiveStaffAccess(user.id)).toBe(false);

      await service.grantVendorAccess(
        user.id,
        '00000000-0000-4000-8000-00000000000a',
      );
      expect(await service.hasActiveStaffAccess(user.id)).toBe(true);

      for (const access of client.accesses) {
        access.deactivatedAt = new Date('2026-11-17T09:00:00.000Z');
      }
      expect(await service.hasActiveStaffAccess(user.id)).toBe(false);
    });
  });

  describe('findActiveAccess', () => {
    it('is null without a grant: a customer is not staff', async () => {
      const { service } = build();
      const user = await service.findOrCreateByPhone(PHONE);

      expect(await service.findActiveAccess(user.id, 'admin')).toBeNull();
    });

    it('returns the access of its own audience only', async () => {
      const { service } = build();
      const user = await service.grantAdminAccess(PHONE);

      expect(await service.findActiveAccess(user.id, 'admin')).toEqual({
        userId: user.id,
        audience: 'admin',
        organisationId: null,
      });
      expect(await service.findActiveAccess(user.id, 'vendor')).toBeNull();
    });

    it('is null once the access is deactivated', async () => {
      const { service, client } = build();
      const user = await service.grantAdminAccess(PHONE);
      const [access] = client.accesses;
      if (access === undefined) {
        throw new Error('expected an access row');
      }
      access.deactivatedAt = new Date();

      expect(await service.findActiveAccess(user.id, 'admin')).toBeNull();
    });
  });

  describe('grantAdminAccess', () => {
    it('creates the user when the phone is new', async () => {
      const { service, client } = build();

      const user = await service.grantAdminAccess(PHONE);

      expect(client.users).toEqual([
        { id: user.id, phone: PHONE, disabledAt: null, deletedAt: null },
      ]);
      expect(client.accesses).toHaveLength(1);
    });

    it('keeps an existing user and changes nothing when repeated', async () => {
      const { service, client } = build();
      const customer = await service.findOrCreateByPhone(PHONE);

      const first = await service.grantAdminAccess(PHONE);
      const second = await service.grantAdminAccess(PHONE);

      expect(first.id).toBe(customer.id);
      expect(second.id).toBe(customer.id);
      expect(client.users).toHaveLength(1);
      expect(client.accesses).toHaveLength(1);
    });

    it('reactivates a deactivated access', async () => {
      const { service, client } = build();
      const user = await service.grantAdminAccess(PHONE);
      const [access] = client.accesses;
      if (access === undefined) {
        throw new Error('expected an access row');
      }
      access.deactivatedAt = new Date();

      await service.grantAdminAccess(PHONE);

      expect(await service.findActiveAccess(user.id, 'admin')).not.toBeNull();
      expect(client.accesses).toHaveLength(1);
    });
  });

  describe('grantVendorAccess', () => {
    const VENDOR_A = '00000000-0000-4000-8000-00000000000a';
    const VENDOR_B = '00000000-0000-4000-8000-00000000000b';

    it('grants active vendor access for the vendor, and again changes nothing', async () => {
      const { service, client } = build();
      const user = await service.findOrCreateByPhone(PHONE);

      await service.grantVendorAccess(user.id, VENDOR_A);
      await service.grantVendorAccess(user.id, VENDOR_A);

      expect(client.accesses).toEqual([
        expect.objectContaining({
          userId: user.id,
          audience: 'vendor',
          organisationId: VENDOR_A,
          deactivatedAt: null,
        }),
      ]);
      await expect(
        service.findActiveAccess(user.id, 'vendor'),
      ).resolves.toEqual({
        userId: user.id,
        audience: 'vendor',
        organisationId: VENDOR_A,
      });
    });

    it('reactivates a deactivated access and points it at the new vendor', async () => {
      const { service, client } = build();
      const user = await service.findOrCreateByPhone(PHONE);
      await service.grantVendorAccess(user.id, VENDOR_A);
      const access = client.accesses[0];
      if (access !== undefined) {
        access.deactivatedAt = new Date('2026-11-15T09:00:00.000Z');
      }

      await service.grantVendorAccess(user.id, VENDOR_B);

      expect(client.accesses).toEqual([
        expect.objectContaining({
          organisationId: VENDOR_B,
          deactivatedAt: null,
        }),
      ]);
    });

    it('refuses with VENDOR_ACCESS_ALREADY_HELD while the user works for another vendor, changing nothing', async () => {
      const { service, client } = build();
      const user = await service.findOrCreateByPhone(PHONE);
      await service.grantVendorAccess(user.id, VENDOR_A);

      await expect(
        service.grantVendorAccess(user.id, VENDOR_B),
      ).rejects.toMatchObject({
        code: ErrorCode.VENDOR_ACCESS_ALREADY_HELD,
      });
      expect(client.accesses).toEqual([
        expect.objectContaining({
          organisationId: VENDOR_A,
          deactivatedAt: null,
        }),
      ]);
    });
  });

  describe('kitchen access', () => {
    const KITCHEN_A = '00000000-0000-4000-8000-0000000000ca';
    const KITCHEN_B = '00000000-0000-4000-8000-0000000000cb';
    const AT = new Date('2026-12-23T09:00:00.000Z');

    it('grants access to the kitchen, named; the kitchen is the principal organisation', async () => {
      const { service, client } = build();
      const user = await service.findOrCreateByPhone(PHONE);

      await service.grantKitchenAccess(user.id, KITCHEN_A, 'سالم');

      expect(client.accesses).toEqual([
        expect.objectContaining({
          audience: 'kitchen',
          kitchenId: KITCHEN_A,
          organisationId: null,
          name: 'سالم',
          deactivatedAt: null,
        }),
      ]);
      await expect(
        service.findActiveAccess(user.id, 'kitchen'),
      ).resolves.toEqual({
        userId: user.id,
        audience: 'kitchen',
        organisationId: KITCHEN_A,
      });
    });

    it('refuses STAFF_ALREADY_EXISTS while active in this kitchen and KITCHEN_ACCESS_ALREADY_HELD in another, changing nothing', async () => {
      const { service, client } = build();
      const user = await service.findOrCreateByPhone(PHONE);
      await service.grantKitchenAccess(user.id, KITCHEN_A, 'سالم');

      await expect(
        service.grantKitchenAccess(user.id, KITCHEN_A, 'غيره'),
      ).rejects.toMatchObject({ code: ErrorCode.STAFF_ALREADY_EXISTS });
      await expect(
        service.grantKitchenAccess(user.id, KITCHEN_B, 'غيره'),
      ).rejects.toMatchObject({ code: ErrorCode.KITCHEN_ACCESS_ALREADY_HELD });
      expect(client.accesses).toEqual([
        expect.objectContaining({ kitchenId: KITCHEN_A, name: 'سالم' }),
      ]);
    });

    it('reactivates a deactivated access, also one with no kitchen (the backfill), and points it here', async () => {
      const { service, client } = build();
      const user = await service.findOrCreateByPhone(PHONE);
      await service.grantKitchenAccess(user.id, KITCHEN_A, 'سالم');
      const access = client.accesses[0];
      if (access === undefined) throw new Error('expected an access row');
      access.kitchenId = null;
      access.deactivatedAt = AT;

      await service.grantKitchenAccess(user.id, KITCHEN_B, 'فهد');

      expect(client.accesses).toEqual([
        expect.objectContaining({
          kitchenId: KITCHEN_B,
          name: 'فهد',
          deactivatedAt: null,
        }),
      ]);
    });

    it('turns the access off and on only in its own kitchen', async () => {
      const { service, client } = build();
      const user = await service.findOrCreateByPhone(PHONE);
      await service.grantKitchenAccess(user.id, KITCHEN_A, 'سالم');

      await expect(
        service.setKitchenAccessActive(user.id, KITCHEN_B, false, AT),
      ).resolves.toBe(false);
      expect(client.accesses[0]?.deactivatedAt).toBeNull();

      await expect(
        service.setKitchenAccessActive(user.id, KITCHEN_A, false, AT),
      ).resolves.toBe(true);
      expect(client.accesses[0]?.deactivatedAt).toEqual(AT);
      await expect(
        service.findActiveAccess(user.id, 'kitchen'),
      ).resolves.toBeNull();

      await service.setKitchenAccessActive(user.id, KITCHEN_A, true, AT);
      expect(client.accesses[0]?.deactivatedAt).toBeNull();
    });
  });
});
