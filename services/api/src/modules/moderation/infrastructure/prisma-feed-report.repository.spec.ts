import { AppError } from '@common/errors/app-error';
import type { DbContext } from '@infra/database/db-context';
import { Prisma } from '@infra/database/generated/prisma/client';
import type { FeedReport as ReportRow } from '@infra/database/generated/prisma/client';
import type { UsersService } from '@modules/users';
import type { NewFeedReport } from '../domain/new-feed-report.type';
import { PrismaFeedReportRepository } from './prisma-feed-report.repository';
import type { ProfilesAndStaffModerationNames } from './profiles-and-staff-moderation-names';

const AT = new Date('2026-12-26T09:00:00.000Z');

const NEW: NewFeedReport = {
  reporterId: 'u1',
  targetType: 'listing',
  targetId: 'l1',
  reportedUserId: 'u2',
  reason: 'fraud',
  note: null,
  context: { type: 'feed_listing', id: 'l1' },
  contextTitle: 'شعير',
  createdAt: AT,
};

const ROW: ReportRow = {
  id: 'r1',
  number: 2001,
  reporterId: 'u1',
  targetType: 'listing',
  targetId: 'l1',
  reportedUserId: 'u2',
  reason: 'fraud',
  note: null,
  status: 'open',
  contextType: 'feed_listing',
  contextId: 'l1',
  contextTitle: 'شعير',
  closedAt: null,
  createdAt: AT,
  updatedAt: AT,
};

/** A unique violation as Prisma 7 reports it through the pg adapter: by index name. */
const violation = (index: string) =>
  new Prisma.PrismaClientKnownRequestError('fake P2002', {
    code: 'P2002',
    clientVersion: 'test',
    meta: {
      modelName: 'FeedReport',
      driverAdapterError: {
        name: 'DriverAdapterError',
        cause: { kind: 'UniqueConstraintViolation', constraint: { index } },
      },
    },
  });

function setup(found: (ReportRow | null)[], create: () => Promise<ReportRow>) {
  const findFirst = jest.fn(() => Promise.resolve(found.shift() ?? null));
  const client = { feedReport: { findFirst, create: jest.fn(create) } };
  const repository = new PrismaFeedReportRepository(
    { client } as unknown as DbContext,
    {} as ProfilesAndStaffModerationNames,
    {} as UsersService,
  );
  return { repository, client };
}

describe('createOrFindOpen', () => {
  it('stores a new open report', async () => {
    const { repository } = setup([null], () => Promise.resolve(ROW));
    expect(await repository.createOrFindOpen(NEW)).toMatchObject({
      created: true,
      report: { id: 'r1', number: 2001, status: 'open' },
    });
  });

  it('answers the open one without inserting', async () => {
    const { repository, client } = setup([ROW], () => Promise.resolve(ROW));
    expect(await repository.createOrFindOpen(NEW)).toMatchObject({
      created: false,
      report: { id: 'r1' },
    });
    expect(client.feedReport.create).not.toHaveBeenCalled();
  });

  it('answers the parallel winner when feed_reports_open_key refuses the insert', async () => {
    const { repository } = setup([null, ROW], () =>
      Promise.reject(violation('feed_reports_open_key')),
    );
    expect(await repository.createOrFindOpen(NEW)).toMatchObject({
      created: false,
      report: { id: 'r1' },
    });
  });

  it('maps another constraint as mapPrismaError does', async () => {
    const { repository } = setup([null], () =>
      Promise.reject(violation('feed_reports_number_key')),
    );
    await expect(repository.createOrFindOpen(NEW)).rejects.toBeInstanceOf(
      AppError,
    );
  });
});
