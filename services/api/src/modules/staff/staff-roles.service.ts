import { Injectable } from '@nestjs/common';
import type { AdminPermission } from '@common/auth/admin-permission.type';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { LocalizedText } from '@common/i18n/localized-text.type';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPage } from '@common/pagination/to-page';
import { toPageRequest } from '@common/pagination/to-page-request';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import type { AuditSnapshot } from '@infra/audit/audit-snapshot.type';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { StaffPageQueryDto } from './dto/staff-page-query.dto';
import type { CreateRoleDto } from './dto/create-role.dto';
import type { RolePageResponseDto } from './dto/role-page-response.dto';
import type { RoleResponseDto } from './dto/role-response.dto';
import type { UpdateRoleDto } from './dto/update-role.dto';
import { assertCanGrant } from './assert-can-grant';
import { STAFF_AUDIT } from './staff-audit-actions.constants';
import { StaffMembersService } from './staff-members.service';
import type { StaffActor } from './staff-actor.type';
import type { StaffRole } from './staff-role.type';
import { toStaffRole } from './to-staff-role';

/** A cursor after every role, for a first page whose only room went to the owner role. */
const AFTER_EVERY_ROLE = {
  createdAt: new Date(8.64e15),
  id: 'ffffffff-ffff-4fff-bfff-ffffffffffff',
};

/**
 * Staff roles (ADM-API-1): the list, adding and changing one. The owner role was made by
 * its migration, allows every area and cannot be changed (ROLE_LOCKED). A change applies
 * to its staff from their next request: AdminPermissionGuard reads the role each time.
 * Nobody changes the role they hold (ROLE_SELF_CHANGE), and someone who is not an owner
 * gives a role only areas they hold (PERMISSION_NOT_HELD).
 */
@Injectable()
export class StaffRolesService {
  constructor(
    private readonly db: DbContext,
    private readonly transactions: TransactionRunner,
    private readonly audit: AuditLogWriter,
    private readonly members: StaffMembersService,
  ) {}

  /** The owner role first (on the first page), then newest first. */
  async list(query: StaffPageQueryDto): Promise<RolePageResponseDto> {
    const page = toPageRequest(query);
    const first = page.cursor === null;
    const room = first ? page.limit - 1 : page.limit;
    try {
      const owner = first
        ? await this.db.client.staffRole.findFirst({ where: { isOwner: true } })
        : null;
      const rows = await this.db.client.staffRole.findMany({
        where: { isOwner: false, ...keysetAfter(page.cursor) },
        orderBy: [...KEYSET_ORDER],
        take: room + 1,
      });
      const rest = toPage(rows.map(toStaffRole), room);
      const roles = [
        ...(owner === null ? [] : [toStaffRole(owner)]),
        ...rest.items,
      ];
      const counts = await this.staffCounts(roles.map((role) => role.id));
      return {
        items: roles.map((role) => this.toResponse(role, counts)),
        nextCursor: toNextCursor({
          items: roles,
          nextCursor:
            room === 0 && rows.length > 0 ? AFTER_EVERY_ROLE : rest.nextCursor,
        }),
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      mapPrismaError(error);
    }
  }

  /** Adds a role, audited; PERMISSION_NOT_HELD for an area the actor lacks. */
  async create(
    body: CreateRoleDto,
    actor: StaffActor,
  ): Promise<RoleResponseDto> {
    assertCanGrant(await this.members.accessOf(actor.userId), {
      isOwner: false,
      permissions: body.permissions,
    });
    const role = await this.transactions.run(async () => {
      const created = toStaffRole(
        await this.db.client.staffRole.create({
          data: {
            nameAr: body.name.ar,
            nameEn: body.name.en,
            permissions: [...body.permissions],
          },
        }),
      );
      await this.audit.write({
        actorId: actor.userId,
        ...STAFF_AUDIT.roleAdded,
        entityId: created.id,
        entityLabel: created.name.ar,
        before: null,
        after: snapshotOf(created),
        ip: actor.ip,
      });
      return created;
    });
    return this.toResponse(role, new Map());
  }

  /**
   * Changes a role's name or areas, audited; NOT_FOUND, ROLE_LOCKED for the owner role,
   * ROLE_SELF_CHANGE for the actor's own role, TARGET_ABOVE_YOU for a role holding an
   * area they lack, PERMISSION_NOT_HELD for giving one.
   */
  async update(
    id: string,
    body: UpdateRoleDto,
    actor: StaffActor,
  ): Promise<RoleResponseDto> {
    const access = await this.members.accessOf(actor.userId);
    const held = await this.db.client.staffMember.findUnique({
      where: { userId: actor.userId },
      select: { roleId: true },
    });
    if (held?.roleId === id) {
      throw new AppError(ErrorCode.ROLE_SELF_CHANGE);
    }
    const role = await this.transactions.run(async () => {
      const before = await this.lock(id);
      if (before === null) {
        throw new AppError(ErrorCode.NOT_FOUND);
      }
      if (before.isOwner) {
        throw new AppError(ErrorCode.ROLE_LOCKED);
      }
      const name: LocalizedText = body.name ?? before.name;
      const permissions: readonly AdminPermission[] =
        body.permissions ?? before.permissions;
      // A manager cannot rename or cut down a role above them, nor give it areas they lack.
      assertCanGrant(access, before, ErrorCode.TARGET_ABOVE_YOU);
      assertCanGrant(access, { isOwner: false, permissions });
      const after = toStaffRole(
        await this.db.client.staffRole.update({
          where: { id },
          data: {
            nameAr: name.ar,
            nameEn: name.en,
            permissions: [...permissions],
          },
        }),
      );
      await this.audit.write({
        actorId: actor.userId,
        ...STAFF_AUDIT.roleChanged,
        entityId: id,
        entityLabel: after.name.ar,
        before: snapshotOf(before),
        after: snapshotOf(after),
        ip: actor.ip,
      });
      return after;
    });
    return this.toResponse(role, await this.staffCounts([role.id]));
  }

  /** The role, its row locked for the rest of the transaction; null when there is none. */
  private async lock(id: string): Promise<StaffRole | null> {
    const rows = await this.db.client.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "staff_roles" WHERE "id" = ${id}::uuid FOR UPDATE`;
    if (rows.length === 0) {
      return null;
    }
    const row = await this.db.client.staffRole.findUnique({ where: { id } });
    return row === null ? null : toStaffRole(row);
  }

  /** How many active staff hold each role. */
  private async staffCounts(
    roleIds: readonly string[],
  ): Promise<ReadonlyMap<string, number>> {
    const groups = await this.db.client.staffMember.groupBy({
      by: ['roleId'],
      where: { roleId: { in: [...roleIds] }, deactivatedAt: null },
      _count: { _all: true },
    });
    return new Map(groups.map((group) => [group.roleId, group._count._all]));
  }

  private toResponse(
    role: StaffRole,
    counts: ReadonlyMap<string, number>,
  ): RoleResponseDto {
    return {
      id: role.id,
      name: role.name,
      isOwner: role.isOwner,
      permissions: [...role.permissions],
      staffCount: counts.get(role.id) ?? 0,
    };
  }
}

function snapshotOf(role: StaffRole): AuditSnapshot {
  return {
    nameAr: role.name.ar,
    nameEn: role.name.en,
    permissions: role.permissions.join(', '),
  };
}
