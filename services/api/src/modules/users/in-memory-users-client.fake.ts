import { randomUUID } from 'node:crypto';

type UserRow = {
  id: string;
  phone: string | null;
  disabledAt: Date | null;
  deletedAt: Date | null;
  isFeedSeller?: boolean;
};

type AccessRow = {
  id: string;
  userId: string;
  audience: string;
  organisationId: string | null;
  kitchenId: string | null;
  name: string | null;
  deactivatedAt: Date | null;
};

/**
 * The part of the database client UsersService uses (`client.user`,
 * `client.userAccess`, `$queryRaw` for the row locks), in memory, for its unit tests.
 * It understands exactly the queries the service sends. Excluded from the build
 * (`*.fake.ts`).
 *
 * Use it as `{ client: fake } as unknown as DbContext`.
 */
export class InMemoryUsersClient {
  readonly users: UserRow[] = [];
  readonly accesses: AccessRow[] = [];
  /** Each row lock taken, in order: `<FOR UPDATE|FOR SHARE> <id>`. */
  readonly locks: string[] = [];

  /**
   * The two row locks (`SELECT … WHERE id = $1 AND deleted_at IS NULL FOR UPDATE` or
   * `FOR SHARE`): the live user with that id, or nothing.
   */
  readonly $queryRaw = (
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<Omit<UserRow, 'deletedAt'>[]> => {
    const sql = strings.join('?');
    const id = values[0];
    if (!/"deleted_at" IS NULL\s+FOR (UPDATE|SHARE)/.test(sql)) {
      throw new Error(`Unexpected query: ${sql}`);
    }
    this.locks.push(
      `${sql.includes('FOR UPDATE') ? 'FOR UPDATE' : 'FOR SHARE'} ${String(id)}`,
    );
    const row = this.users.find(
      (user) => user.id === id && user.deletedAt === null,
    );
    return Promise.resolve(
      row === undefined
        ? []
        : [{ id: row.id, phone: row.phone, disabledAt: row.disabledAt }],
    );
  };

  readonly user = {
    createMany: (args: {
      data: { phone: string }[];
      skipDuplicates: boolean;
    }): Promise<{ count: number }> => {
      let count = 0;
      for (const { phone } of args.data) {
        if (!this.users.some((row) => row.phone === phone)) {
          this.users.push({
            id: randomUUID(),
            phone,
            disabledAt: null,
            deletedAt: null,
          });
          count += 1;
        }
      }
      return Promise.resolve({ count });
    },
    findUnique: (args: {
      where: { phone: string };
    }): Promise<UserRow | null> => {
      const row = this.users.find((user) => user.phone === args.where.phone);
      return Promise.resolve(row === undefined ? null : { ...row });
    },
    findFirst: (args: {
      where: { id: string; deletedAt: null };
    }): Promise<UserRow | null> => {
      const row = this.users.find(
        (user) => user.id === args.where.id && user.deletedAt === null,
      );
      return Promise.resolve(row === undefined ? null : { ...row });
    },
    /** feedSellersAmong: `where: { id: { in }, deletedAt: null, isFeedSeller: true }`. */
    findMany: (args: {
      where: { id: { in: string[] }; deletedAt: null; isFeedSeller: true };
    }): Promise<{ id: string }[]> =>
      Promise.resolve(
        this.users
          .filter(
            (user) =>
              args.where.id.in.includes(user.id) &&
              user.deletedAt === null &&
              user.isFeedSeller === true,
          )
          .map(({ id }) => ({ id })),
      ),
    /** markDeleted's and markFeedSeller's conditional update: `where: { id, deletedAt: null }`. */
    updateMany: (args: {
      where: { id: string; deletedAt: null };
      data: { phone: null; deletedAt: Date } | { isFeedSeller: true };
    }): Promise<{ count: number }> => {
      const row = this.users.find(
        (user) => user.id === args.where.id && user.deletedAt === null,
      );
      if (row === undefined) {
        return Promise.resolve({ count: 0 });
      }
      Object.assign(row, args.data);
      return Promise.resolve({ count: 1 });
    },
  };

  readonly userAccess = {
    createMany: (args: {
      data: {
        userId: string;
        audience: string;
        organisationId?: string;
        kitchenId?: string;
        name?: string;
      }[];
      skipDuplicates: boolean;
    }): Promise<{ count: number }> => {
      let count = 0;
      for (const {
        userId,
        audience,
        organisationId,
        kitchenId,
        name,
      } of args.data) {
        if (
          !this.accesses.some(
            (row) => row.userId === userId && row.audience === audience,
          )
        ) {
          this.accesses.push({
            id: randomUUID(),
            userId,
            audience,
            organisationId: organisationId ?? null,
            kitchenId: kitchenId ?? null,
            name: name ?? null,
            deactivatedAt: null,
          });
          count += 1;
        }
      }
      return Promise.resolve({ count });
    },
    /**
     * The conditional updates the service sends: plain field equality, `deactivatedAt:
     * { not: null }` or `null`, and grantVendorAccess's `OR: [{ organisationId },
     * { deactivatedAt: { not: null } }]`; every field of `data` is written.
     */
    updateMany: (args: {
      where: AccessWhere;
      data: Partial<Omit<AccessRow, 'id' | 'userId' | 'audience'>>;
    }): Promise<{ count: number }> => {
      let count = 0;
      for (const row of this.accesses) {
        if (accessMatches(row, args.where)) {
          Object.assign(
            row,
            Object.fromEntries(
              Object.entries(args.data).filter(
                ([, value]) => value !== undefined,
              ),
            ),
          );
          count += 1;
        }
      }
      return Promise.resolve({ count });
    },
    findFirst: (args: { where: AccessWhere }): Promise<AccessRow | null> => {
      const row = this.accesses.find((access) =>
        accessMatches(access, args.where),
      );
      return Promise.resolve(row === undefined ? null : { ...row });
    },
    /** hasActiveStaffAccess: `where: { userId, deactivatedAt: null }`. */
    count: (args: { where: AccessWhere }): Promise<number> =>
      Promise.resolve(
        this.accesses.filter((access) => accessMatches(access, args.where))
          .length,
      ),
  };
}

type AccessWhere = Readonly<{
  userId?: string;
  audience?: string;
  kitchenId?: string;
  organisationId?: string;
  deactivatedAt?: null | { not: null };
  OR?: readonly AccessWhere[];
}>;

/** Whether an access row matches a `where` of the shapes the service sends. */
function accessMatches(row: AccessRow, where: AccessWhere): boolean {
  const { OR, deactivatedAt, ...fields } = where;
  return (
    Object.entries(fields).every(
      ([key, value]) => row[key as keyof AccessRow] === value,
    ) &&
    (deactivatedAt === undefined ||
      (deactivatedAt === null
        ? row.deactivatedAt === null
        : row.deactivatedAt !== null)) &&
    (OR === undefined || OR.some((each) => accessMatches(row, each)))
  );
}
