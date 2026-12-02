import { DevicesService, InboxService } from '@modules/notifications';
import { Injectable } from '@nestjs/common';
import {
  CustomerAddressesService,
  CustomerProfilesService,
  MarketingConsentsService,
} from '@modules/customers';
import type { CustomerData } from '../domain/ports/customer-data.port';

/** A customer's data erased through the customers module's services. */
@Injectable()
export class CustomersServiceCustomerData implements CustomerData {
  constructor(
    private readonly profiles: CustomerProfilesService,
    private readonly addresses: CustomerAddressesService,
    private readonly consents: MarketingConsentsService,
    private readonly devices: DevicesService,
    private readonly inbox: InboxService,
  ) {}

  async eraseOf(userId: string): Promise<void> {
    await this.devices.eraseOf(userId);
    await this.inbox.eraseOf(userId);
    await this.consents.withdrawForDeletion(userId);
    await this.addresses.eraseOf(userId);
    await this.profiles.eraseOf(userId);
  }
}
