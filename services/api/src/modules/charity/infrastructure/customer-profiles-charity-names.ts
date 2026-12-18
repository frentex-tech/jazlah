import { Injectable } from '@nestjs/common';
import { CustomerProfilesService } from '@modules/customers';
import type { CharityCustomerNames } from '../domain/ports/charity-customer-names.port';

/** `CharityCustomerNames` on the customers module's profiles. */
@Injectable()
export class CustomerProfilesCharityNames implements CharityCustomerNames {
  constructor(private readonly profiles: CustomerProfilesService) {}

  async namesOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, string | null>> {
    const profiles = await this.profiles.profilesOf(userIds);
    return new Map(
      userIds.map((id) => [id, profiles.get(id)?.fullName ?? null]),
    );
  }
}
