import { Inject, Injectable } from '@nestjs/common';
import { ADMIN_PERMISSIONS } from '@common/auth/admin-permissions.constants';
import type { AdminAccess } from '@common/auth/admin-access.type';
import type { AdminPermission } from '@common/auth/admin-permission.type';
import type { AdminAccessReader } from '@common/auth/admin-access-reader.interface';
import type { StaffPageQueryDto } from './dto/staff-page-query.dto';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPage } from '@common/pagination/to-page';
import { toPageRequest } from '@common/pagination/to-page-request';
import { maskPhoneNumber } from '@common/phone/mask-phone-number';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import type { AuditSnapshot } from '@infra/audit/audit-snapshot.type';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { UsersService } from '@modules/users';
import type { CreateStaffDto } from './dto/create-staff.dto';
import type { StaffPageResponseDto } from './dto/staff-page-response.dto';
import type { StaffResponseDto } from './dto/staff-response.dto';
import type { UpdateStaffDto } from './dto/update-staff.dto';
import { removesAnOwner } from './removes-an-owner';
import { assertCanGrant } from './assert-can-grant';
import { STAFF_AUDIT } from './staff-audit-actions.constants';
import { STAFF_SESSIONS, type StaffSessions } from './staff-sessions.port';
import type { StaffActor } from './staff-actor.type';
import type { StaffRole } from './staff-role.type';
import { toStaffRole } from './to-staff-role';

type MemberRow = Readonly<{
  id: string;
  userId: string;
  name: string;
  deactivatedAt: Date | null;
  createdAt: Date;
  role: Parameters<typeof toStaffRole>[0];
}>;

/**
 * Staff of the admin dashboard (ADM-API-1): the list, adding and changing one, and what
 * each may open (AdminAccessReader, read by AdminPermissionGuard on every admin request).
 * Signing in stays the users module's admin access: adding staff grants it, deactivating
 * turns it off (signing in and refreshing refuse) and the guard refuses their routes at
 * once. Nobody changes themselves (STAFF_SELF_CHANGE), and the last active owner cannot
 * be demoted or deactivated (ROLE_LOCKED); the owner role's row lock serialises that
 * check.
 */
@Injectable()
export class StaffMembersService implements AdminAccessReader {
  constructor(
    private readonly db: DbContext,
    private readonly transactions: TransactionRunner,
    private readonly users: UsersService,
    private readonly audit: AuditLogWriter,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(STAFF_SESSIONS) private readonly sessions: StaffSessions,
  ) {}

  async accessOf(userId: string): Promise<AdminAccess | null> {
    const member = await this.db.client.staffMember.findUnique({
      where: { userId },
      include: { role: true },
    });
    if (member !== null) {
      const role = toStaffRole(member.role);
      return member.deactivatedAt !== null
        ? null
        : { isOwner: role.isOwner, permissions: role.permissions };
    }
    // shortcut: an admin granted outside the staff page (`pnpm admin:create`, the seeds)
    // has no staff row and is an owner, unlisted and not counted by the last-owner rule;
    // give admin:create a staff row if that matters.
    return (await this.users.findActiveAccess(userId, 'admin')) === null
      ? null
      : { isOwner: true, permissions: ADMIN_PERMISSIONS };
  }

  /**
   * The name to show for each of these users (complaints' assignee, the audit log's actor):
   * their staff name, else the name a kitchen user was invited with (the order timeline's
   * kitchen actor, QA K-5), else their phone (an admin from `pnpm admin:create` or the
   * seeds has no staff row). A user who is neither, or deleted, is left out.
   */
  async namesOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, string>> {
    const ids = [...new Set(userIds)];
    const rows = await this.db.client.staffMember.findMany({
      where: { userId: { in: ids } },
      select: { userId: true, name: true },
    });
    const names = new Map(
      rows.flatMap((row) =>
        row.name.trim() === '' ? [] : [[row.userId, row.name] as const],
      ),
    );
    const kitchen = await this.users.kitchenUserNamesOf(
      ids.filter((id) => !names.has(id)),
    );
    for (const [id, name] of kitchen) names.set(id, name);
    const unnamed = ids.filter((id) => !names.has(id));
    const users = await Promise.all(
      unnamed.map((id) => this.users.findById(id)),
    );
    for (const user of users) {
      if (user !== null) names.set(user.id, user.phone);
    }
    return names;
  }

  /**
   * The active staff who hold an area (an owner holds every one), by name: who can be
   * given work in it. Admins without a staff row are left out, as from the staff list.
   */
  async activeHolding(
    permission: AdminPermission,
  ): Promise<{ userId: string; name: string }[]> {
    // shortcut: unpaged; staff are tens, page it if a picker ever lists hundreds.
    return this.db.client.staffMember.findMany({
      where: {
        deactivatedAt: null,
        role: { OR: [{ isOwner: true }, { permissions: { has: permission } }] },
      },
      select: { userId: true, name: true },
      orderBy: [{ name: 'asc' }, { userId: 'asc' }],
    });
  }

  /** Newest first. */
  async list(query: StaffPageQueryDto): Promise<StaffPageResponseDto> {
    const page = toPageRequest(query);
    const rows = await this.db.client.staffMember.findMany({
      where: keysetAfter(page.cursor),
      orderBy: [...KEYSET_ORDER],
      take: page.limit + 1,
      include: { role: true },
    });
    const members = toPage(rows, page.limit);
    return {
      items: await this.toResponses(members.items),
      nextCursor: toNextCursor(members),
    };
  }

  /** Adds a staff member and grants admin access to their mobile, audited. */
  async create(
    body: CreateStaffDto,
    actor: StaffActor,
  ): Promise<StaffResponseDto> {
    const access = await this.accessOf(actor.userId);
    const member = await this.transactions.run(async () => {
      const role = await this.findRole(body.roleId);
      assertCanGrant(access, role);
      // Already an admin: an owner from `pnpm admin:create` has no staff row, and a row would
      // make a non-owner's role theirs (ROLE_LOCKED); anyone else is already staff.
      const existing = await this.users.findByPhone(body.phone);
      if (
        existing !== null &&
        (await this.users.findActiveAccess(existing.id, 'admin')) !== null
      ) {
        const listed = await this.db.client.staffMember.count({
          where: { userId: existing.id },
        });
        throw new AppError(
          listed === 0 && access?.isOwner !== true
            ? ErrorCode.ROLE_LOCKED
            : ErrorCode.STAFF_ALREADY_EXISTS,
        );
      }
      // Staff access would hide a customer from the admin's customers: never convert one.
      if (await this.users.isCustomerPhone(body.phone)) {
        throw new AppError(ErrorCode.STAFF_PHONE_IS_CUSTOMER);
      }
      const user = await this.users.grantAdminAccess(body.phone);
      const { count } = await this.db.client.staffMember.createMany({
        data: [{ userId: user.id, name: body.name, roleId: role.id }],
        skipDuplicates: true,
      });
      if (count === 0) {
        throw new AppError(ErrorCode.STAFF_ALREADY_EXISTS);
      }
      const created = await this.findMember(user.id);
      await this.audit.write({
        actorId: actor.userId,
        ...STAFF_AUDIT.memberAdded,
        entityId: user.id,
        entityLabel: created.name,
        before: null,
        after: snapshotOf(created),
        ip: actor.ip,
      });
      return created;
    });
    return (await this.toResponses([member]))[0];
  }

  /**
   * Changes a staff member's role or turns them off or on, audited. NOT_FOUND for an
   * unknown member or role; STAFF_SELF_ROLE_CHANGE or STAFF_SELF_CHANGE for yourself;
   * TARGET_ABOVE_YOU for someone above you;
   * STAFF_PHONE_IS_CUSTOMER for reactivating a phone that signed in to the customer app; ROLE_LOCKED when it would
   * leave no active owner.
   */
  async update(
    userId: string,
    body: UpdateStaffDto,
    actor: StaffActor,
  ): Promise<StaffResponseDto> {
    if (userId === actor.userId) {
      throw new AppError(
        body.roleId === undefined
          ? ErrorCode.STAFF_SELF_CHANGE
          : ErrorCode.STAFF_SELF_ROLE_CHANGE,
      );
    }
    const access = await this.accessOf(actor.userId);
    const member = await this.transactions.run(async () => {
      await this.db.client.$queryRaw`
        SELECT "id" FROM "staff_roles" WHERE "is_owner" FOR UPDATE`;
      const before = await this.findMember(userId);
      const role =
        body.roleId === undefined
          ? toStaffRole(before.role)
          : await this.findRole(body.roleId);
      // Changing or turning off someone above you; then raising someone above you.
      assertCanGrant(
        access,
        toStaffRole(before.role),
        ErrorCode.TARGET_ABOVE_YOU,
      );
      assertCanGrant(access, role);
      const active = body.isActive ?? before.deactivatedAt === null;
      // While deactivated they may have signed in to the customer app (before ACCOUNT_IS_STAFF covered it).
      if (
        active &&
        before.deactivatedAt !== null &&
        (await this.sessions.hasSignedInAsCustomer(userId))
      ) {
        throw new AppError(ErrorCode.STAFF_PHONE_IS_CUSTOMER);
      }
      if (
        removesAnOwner(
          {
            isOwner: before.role.isOwner,
            active: before.deactivatedAt === null,
          },
          { isOwner: role.isOwner, active },
        ) &&
        (await this.activeOwners()) <= 1
      ) {
        throw new AppError(ErrorCode.ROLE_LOCKED);
      }
      const now = this.clock.now();
      await this.db.client.staffMember.update({
        where: { userId },
        data: {
          roleId: role.id,
          deactivatedAt: active ? null : (before.deactivatedAt ?? now),
        },
      });
      if (active !== (before.deactivatedAt === null)) {
        await this.users.setAdminAccessActive(userId, active, now);
        // For good: reactivating them later does not bring these sessions back.
        if (!active) await this.sessions.endAll(userId, now, 'admin');
      }
      const after = await this.findMember(userId);
      await this.audit.write({
        actorId: actor.userId,
        ...STAFF_AUDIT.memberChanged,
        entityId: userId,
        entityLabel: after.name,
        before: snapshotOf(before),
        after: snapshotOf(after),
        ip: actor.ip,
      });
      return after;
    });
    return (await this.toResponses([member]))[0];
  }

  private async findRole(id: string): Promise<StaffRole> {
    const row = await this.db.client.staffRole.findUnique({ where: { id } });
    if (row === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return toStaffRole(row);
  }

  private async findMember(userId: string): Promise<MemberRow> {
    const row = await this.db.client.staffMember.findUnique({
      where: { userId },
      include: { role: true },
    });
    if (row === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return row;
  }

  private activeOwners(): Promise<number> {
    return this.db.client.staffMember.count({
      where: { deactivatedAt: null, role: { isOwner: true } },
    });
  }

  private async toResponses(
    rows: readonly MemberRow[],
  ): Promise<StaffResponseDto[]> {
    const accounts = await this.users.staffAccountsOf(
      rows.map((row) => row.userId),
    );
    return rows.map((row) => {
      const account = accounts.get(row.userId);
      return {
        id: row.userId,
        name: row.name,
        phone: account?.phone == null ? '' : maskPhoneNumber(account.phone),
        role: { id: row.role.id, name: toStaffRole(row.role).name },
        lastSignInAt: account?.lastSignInAt ?? null,
        isActive: row.deactivatedAt === null,
      };
    });
  }
}

function snapshotOf(member: MemberRow): AuditSnapshot {
  return {
    name: member.name,
    role: member.role.nameAr,
    isActive: member.deactivatedAt === null ? 'true' : 'false',
  };
}
