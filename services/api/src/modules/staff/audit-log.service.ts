import type { OrderAuditEntry } from '@modules/orders';
import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Language } from '@common/i18n/language.type';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPage } from '@common/pagination/to-page';
import { toPageRequest } from '@common/pagination/to-page-request';
import { escapeLikePattern } from '@common/text/escape-like-pattern';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { AUDIT_FIELD_LABELS } from './audit-field-labels.constants';
import type { AuditChangeResponseDto } from './dto/audit-change-response.dto';
import type { AuditLogEntryDetailResponseDto } from './dto/audit-log-entry-detail-response.dto';
import type { AuditLogEntryResponseDto } from './dto/audit-log-entry-response.dto';
import type { AuditLogPageResponseDto } from './dto/audit-log-page-response.dto';
import type { ListAuditLogQueryDto } from './dto/list-audit-log-query.dto';
import { StaffMembersService } from './staff-members.service';

type EntryRow = Readonly<{
  id: string;
  number: number;
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string;
  entityLabel: string | null;
  ip: string | null;
  before: unknown;
  after: unknown;
  createdAt: Date;
}>;

/** An entry number as typed: `A-10342`, `a10342` or `10342`. */
const ENTRY_NUMBER = /^a?-?(\d{1,9})$/i;

/**
 * The audit log as the admin dashboard reads it (ADM-API-1): every entry any module
 * wrote through AuditLogWriter, newest first, filtered; actors named as
 * `StaffMembersService.namesOf` names them (staff name, else phone). The only reader of `audit_logs`.
 */
@Injectable()
export class AuditLogService {
  constructor(
    private readonly db: DbContext,
    private readonly staff: StaffMembersService,
  ) {}

  async list(query: ListAuditLogQueryDto): Promise<AuditLogPageResponseDto> {
    const page = toPageRequest(query);
    const { actorId, action, from, to, q } = query;
    // Both are `yyyy-MM-dd`, so the text order is the date order.
    if (from !== undefined && to !== undefined && from > to) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [{ field: 'to', constraints: ['afterFrom'] }],
      });
    }
    const number = q === undefined ? null : ENTRY_NUMBER.exec(q)?.[1];
    const actorsNamed =
      q === undefined
        ? []
        : await this.db.client.staffMember.findMany({
            where: {
              name: { contains: escapeLikePattern(q), mode: 'insensitive' },
            },
            select: { userId: true },
          });
    const text = q === undefined ? null : escapeLikePattern(q);
    // Under AND, so they never meet the createdAt and OR of keysetAfter.
    const and = [
      ...(from === undefined
        ? []
        : [{ createdAt: { gte: RiyadhCalendar.startOf(from) } }]),
      ...(to === undefined
        ? []
        : [
            {
              createdAt: {
                lt: RiyadhCalendar.startOf(RiyadhCalendar.addDays(to, 1)),
              },
            },
          ]),
      ...(text === null
        ? []
        : [
            {
              OR: [
                ...(number == null ? [] : [{ number: Number(number) }]),
                {
                  entityLabel: {
                    contains: text,
                    mode: 'insensitive' as const,
                  },
                },
                { actorId: { in: actorsNamed.map((row) => row.userId) } },
              ],
            },
          ]),
    ];
    const rows = await this.db.client.auditLog.findMany({
      where: {
        ...(actorId === undefined ? {} : { actorId }),
        ...(action === undefined ? {} : { action }),
        AND: and,
        ...keysetAfter(page.cursor),
      },
      orderBy: [...KEYSET_ORDER],
      take: page.limit + 1,
    });
    const entries = toPage(rows, page.limit);
    const names = await this.actorNames(entries.items);
    return {
      items: entries.items.map((row) => this.toResponse(row, names)),
      nextCursor: toNextCursor(entries),
    };
  }

  /** One entry with its snapshots; NOT_FOUND for none. */
  async get(
    id: string,
    language: Language,
  ): Promise<AuditLogEntryDetailResponseDto> {
    const row = await this.db.client.auditLog.findUnique({ where: { id } });
    if (row === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return {
      ...this.toResponse(row, await this.actorNames([row])),
      before: toChanges(row.before, language),
      after: toChanges(row.after, language),
    };
  }

  /** The orders module's `OrderAuditTrail`: one order's entries with `action`, oldest first. */
  entriesOf(orderId: string, action: string): Promise<OrderAuditEntry[]> {
    return this.entriesOfEntity('order', orderId, action);
  }

  /** The orders module's `OrderAuditTrail`: one entity's entries with `action`, oldest first. */
  async entriesOfEntity(
    entity: string,
    entityId: string,
    action: string,
  ): Promise<OrderAuditEntry[]> {
    const rows = await this.db.client.auditLog.findMany({
      where: { entity, entityId, action },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { createdAt: true, actorId: true, metadata: true },
    });
    return rows.map((row) => ({
      at: row.createdAt,
      actorId: row.actorId,
      metadata:
        row.metadata !== null &&
        typeof row.metadata === 'object' &&
        !Array.isArray(row.metadata)
          ? row.metadata
          : null,
    }));
  }

  private actorNames(
    rows: readonly EntryRow[],
  ): Promise<ReadonlyMap<string, string>> {
    return this.staff.namesOf(
      rows.flatMap((row) => (row.actorId === null ? [] : [row.actorId])),
    );
  }

  private toResponse(
    row: EntryRow,
    names: ReadonlyMap<string, string>,
  ): AuditLogEntryResponseDto {
    return {
      id: row.id,
      number: `A-${row.number}`,
      actor:
        row.actorId === null
          ? null
          : { id: row.actorId, name: names.get(row.actorId) ?? null },
      action: row.action,
      entity: { type: row.entity, id: row.entityId, label: row.entityLabel },
      ip: row.ip,
      at: row.createdAt,
    };
  }
}

/** A stored snapshot as the fields to show; null when the entry has none. */
function toChanges(
  snapshot: unknown,
  language: Language,
): AuditChangeResponseDto[] | null {
  if (
    snapshot === null ||
    typeof snapshot !== 'object' ||
    Array.isArray(snapshot)
  ) {
    return null;
  }
  return Object.entries(snapshot).map(([key, value]) => ({
    key,
    label: AUDIT_FIELD_LABELS[key]?.[language] ?? key,
    value:
      typeof value === 'string'
        ? value
        : value == null
          ? null
          : JSON.stringify(value),
  }));
}
