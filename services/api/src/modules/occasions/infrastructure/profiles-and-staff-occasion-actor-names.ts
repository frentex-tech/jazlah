import { Injectable } from '@nestjs/common';
import {
  CustomerProfilesService,
  type CustomerProfile,
} from '@modules/customers';
import { StaffMembersService } from '@modules/staff';
import type { OccasionActorNames } from '../domain/ports/occasion-actor-names.port';

/** `OccasionActorNames`: customers' full names (customer profiles) and staff names (staff, else the phone). */
@Injectable()
export class ProfilesAndStaffOccasionActorNames implements OccasionActorNames {
  constructor(
    private readonly profiles: CustomerProfilesService,
    private readonly staff: StaffMembersService,
  ) {}

  async namesOf(
    ids: Readonly<{ customers: readonly string[]; admins: readonly string[] }>,
  ): Promise<ReadonlyMap<string, string>> {
    const [profiles, staff] = await Promise.all([
      ids.customers.length === 0
        ? new Map<string, CustomerProfile>()
        : this.profiles.profilesOf(ids.customers),
      ids.admins.length === 0
        ? new Map<string, string>()
        : this.staff.namesOf(ids.admins),
    ]);
    const names = new Map<string, string>(staff);
    for (const id of ids.customers) {
      const name = profiles.get(id)?.fullName;
      if (name !== undefined && name !== null && name.trim() !== '')
        names.set(id, name);
    }
    return names;
  }
}
