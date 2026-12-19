import { Injectable } from '@nestjs/common';
import { StaffMembersService } from '@modules/staff';
import type { FinanceStaff } from '../domain/ports/finance-staff.port';

/** `FinanceStaff` on staff's `StaffMembersService`. */
@Injectable()
export class StaffFinanceStaff implements FinanceStaff {
  constructor(private readonly staff: StaffMembersService) {}

  namesOf(userIds: readonly string[]): Promise<ReadonlyMap<string, string>> {
    return this.staff.namesOf(userIds);
  }
}
