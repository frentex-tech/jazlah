import type {
  CustomerAddressesService,
  CustomerProfilesService,
  MarketingConsentsService,
} from '@modules/customers';
import type { DevicesService, InboxService } from '@modules/notifications';
import { CustomersServiceCustomerData } from './customers-service-customer-data';
it('erases notification data synchronously with the existing account-deletion work', async () => {
  const calls: string[] = [];
  const service = new CustomersServiceCustomerData(
    {
      eraseOf: () => {
        calls.push('profile');
        return Promise.resolve();
      },
    } as unknown as CustomerProfilesService,
    {
      eraseOf: () => {
        calls.push('addresses');
        return Promise.resolve();
      },
    } as unknown as CustomerAddressesService,
    {
      withdrawForDeletion: () => {
        calls.push('consent');
        return Promise.resolve();
      },
    } as unknown as MarketingConsentsService,
    {
      eraseOf: () => {
        calls.push('devices');
        return Promise.resolve();
      },
    } as unknown as DevicesService,
    {
      eraseOf: () => {
        calls.push('inbox');
        return Promise.resolve();
      },
    } as unknown as InboxService,
  );
  await service.eraseOf('user');
  expect(calls).toEqual([
    'devices',
    'inbox',
    'consent',
    'addresses',
    'profile',
  ]);
});
