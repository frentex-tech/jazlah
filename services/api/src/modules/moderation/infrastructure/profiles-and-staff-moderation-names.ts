import { Injectable } from '@nestjs/common';
import { CustomerProfilesService } from '@modules/customers';
import { StaffMembersService } from '@modules/staff';

/**
 * The names moderation screens show: customers' full names (customer profiles: a
 * reporter, a reported or banned user) and staff names (staff, else the phone: a step's
 * actor, `bannedBy`). An id without one is absent from the map.
 */
@Injectable()
export class ProfilesAndStaffModerationNames {
  constructor(
    private readonly profiles: CustomerProfilesService,
    private readonly staff: StaffMembersService,
  ) {}

  async customers(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, string>> {
    if (ids.length === 0) return new Map();
    const profiles = await this.profiles.profilesOf([...new Set(ids)]);
    const names = new Map<string, string>();
    for (const [id, profile] of profiles) {
      if (profile.fullName !== null && profile.fullName.trim() !== '')
        names.set(id, profile.fullName);
    }
    return names;
  }

  staffNames(ids: readonly string[]): Promise<ReadonlyMap<string, string>> {
    return ids.length === 0
      ? Promise.resolve(new Map())
      : this.staff.namesOf(ids);
  }

  /** The customers whose full name contains `text` (a list's search). */
  customersNamed(text: string): Promise<string[]> {
    return this.profiles.userIdsNamed(text);
  }
}
