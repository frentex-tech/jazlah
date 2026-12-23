import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { STAFF_SESSIONS, type StaffSessions } from '@modules/staff';
import { UsersService, type KitchenAccess } from '@modules/users';
import type { CreateKitchenUserDto } from './dto/create-kitchen-user.dto';
import type { KitchenUserListResponseDto } from './dto/kitchen-user-list-response.dto';
import type { KitchenUserResponseDto } from './dto/kitchen-user-response.dto';
import { KITCHENS_AUDIT } from './kitchen-audit-actions.constants';
import { KitchensService } from './kitchens.service';
import { toKitchenUserResponse } from './to-kitchen-user-response';

/**
 * The users of a kitchen's panel (contract kitchens.md §5.3): the list, inviting one by
 * phone (the user is created when none has it; they sign in with the staff OTP for the
 * `kitchen` audience) and turning one off or on, each audited. The access itself is the
 * users module's (`UsersService.grantKitchenAccess`, `setKitchenAccessActive`): a phone
 * active in another kitchen is KITCHEN_ACCESS_ALREADY_HELD, in this one
 * STAFF_ALREADY_EXISTS. Deactivating ends the user's kitchen sessions for good. Every
 * change locks the kitchen's row first.
 */
@Injectable()
export class KitchenUsersService {
  constructor(
    private readonly kitchens: KitchensService,
    private readonly users: UsersService,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    private readonly audit: AuditLogWriter,
    @Inject(STAFF_SESSIONS) private readonly sessions: StaffSessions,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** Every user of the kitchen, earliest invited first; NOT_FOUND for an unknown kitchen. */
  async list(kitchenId: string): Promise<KitchenUserListResponseDto> {
    await this.kitchens.assertExists(kitchenId);
    const accesses = await this.users.kitchenAccessesOf([kitchenId]);
    return { items: accesses.map(toKitchenUserResponse) };
  }

  /** Invites a user to the kitchen by phone, audited. */
  async add(
    kitchenId: string,
    body: CreateKitchenUserDto,
    actorId: string,
  ): Promise<KitchenUserResponseDto> {
    const access = await this.transactions.run(async () => {
      await this.kitchens.lock(kitchenId);
      const user = await this.users.findOrCreateByPhone(body.phone);
      await this.users.grantKitchenAccess(user.id, kitchenId, body.name);
      await this.audit.write({
        actorId,
        ...KITCHENS_AUDIT.userAdded,
        entityId: user.id,
        entityLabel: body.name,
        metadata: { kitchenId },
      });
      return this.accessOf(kitchenId, user.id);
    });
    return toKitchenUserResponse(access);
  }

  /**
   * Turns a kitchen user off (their kitchen sessions end) or back on, audited; the same
   * state again changes nothing. NOT_FOUND for a kitchen or user not linked.
   */
  async setActive(
    kitchenId: string,
    userId: string,
    isActive: boolean,
    actorId: string,
  ): Promise<KitchenUserResponseDto> {
    const access = await this.transactions.run(async () => {
      await this.kitchens.lock(kitchenId);
      const before = await this.accessOf(kitchenId, userId);
      if (before.isActive === isActive) {
        return before;
      }
      const now = this.clock.now();
      await this.users.setKitchenAccessActive(userId, kitchenId, isActive, now);
      // For good: reactivating them later does not bring these sessions back.
      if (!isActive) await this.sessions.endAll(userId, now, 'kitchen');
      await this.audit.write({
        actorId,
        ...(isActive
          ? KITCHENS_AUDIT.userReactivated
          : KITCHENS_AUDIT.userDeactivated),
        entityId: userId,
        entityLabel: before.name,
        metadata: { kitchenId },
      });
      return this.accessOf(kitchenId, userId);
    });
    return toKitchenUserResponse(access);
  }

  private async accessOf(
    kitchenId: string,
    userId: string,
  ): Promise<KitchenAccess> {
    const access = (await this.users.kitchenAccessesOf([kitchenId])).find(
      (each) => each.userId === userId,
    );
    if (access === undefined) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return access;
  }
}
