import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { Dish } from '../domain/dish.type';
import type { DishChanges } from '../domain/dish-changes.type';
import type { NewDish } from '../domain/new-dish.type';
import type { DishRepository } from '../domain/ports/dish.repository.port';
import { toDish } from './dish.mapper';

/** The unique name indexes of `dishes` (on `lower(name_…)`), by the name they guard. */
const NAME_KEYS: Readonly<Record<string, 'ar' | 'en'>> = {
  dishes_name_ar_key: 'ar',
  dishes_name_en_key: 'en',
};

const NAME_ORDER = [
  { nameAr: 'asc' },
  { id: 'asc' },
] as const satisfies Prisma.DishOrderByWithRelationInput[];

/**
 * The dishes (KIT-API-1). A name used by another dish violates `dishes_name_ar_key` or
 * `dishes_name_en_key`: DISH_NAME_TAKEN with the field. Outside a transaction (one
 * statement each), so the violation can be caught.
 */
@Injectable()
export class PrismaDishRepository implements DishRepository {
  constructor(private readonly db: DbContext) {}

  async create(dish: NewDish): Promise<Dish> {
    try {
      return toDish(
        await this.db.client.dish.create({
          data: {
            nameAr: dish.name.ar,
            nameEn: dish.name.en,
            servesPeople: dish.servesPeople,
            costHalalas: dish.cost.halalas,
            isActive: dish.isActive ?? true,
          },
        }),
      );
    } catch (error) {
      rethrowNameTaken(error);
    }
  }

  async update(id: string, changes: DishChanges): Promise<Dish | null> {
    try {
      const { count } = await this.db.client.dish.updateMany({
        where: { id },
        data: {
          ...(changes.name === undefined
            ? {}
            : { nameAr: changes.name.ar, nameEn: changes.name.en }),
          ...(changes.servesPeople === undefined
            ? {}
            : { servesPeople: changes.servesPeople }),
          ...(changes.cost === undefined
            ? {}
            : { costHalalas: changes.cost.halalas }),
          ...(changes.isActive === undefined
            ? {}
            : { isActive: changes.isActive }),
        },
      });
      if (count === 0) {
        return null;
      }
      const row = await this.db.client.dish.findUnique({ where: { id } });
      return row === null ? null : toDish(row);
    } catch (error) {
      rethrowNameTaken(error);
    }
  }

  async findByIds(ids: readonly string[]): Promise<Dish[]> {
    if (ids.length === 0) {
      return [];
    }
    try {
      const rows = await this.db.client.dish.findMany({
        where: { id: { in: [...ids] } },
        orderBy: [...NAME_ORDER],
      });
      return rows.map(toDish);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  async list(
    filter: Readonly<{ isActive?: boolean }>,
    page: PageRequest,
  ): Promise<Page<Dish>> {
    try {
      const client = this.db.client;
      const at =
        page.cursor === null
          ? null
          : await client.dish.findUnique({
              where: { id: page.cursor.id },
              select: { id: true, nameAr: true },
            });
      if (page.cursor !== null && at === null) {
        return { items: [], nextCursor: null };
      }
      const rows = await client.dish.findMany({
        where: {
          ...(filter.isActive === undefined
            ? {}
            : { isActive: filter.isActive }),
          ...(at === null
            ? {}
            : {
                OR: [
                  { nameAr: { gt: at.nameAr } },
                  { nameAr: at.nameAr, id: { gt: at.id } },
                ],
              }),
        },
        orderBy: [...NAME_ORDER],
        take: page.limit + 1,
      });
      return toPage(rows.map(toDish), page.limit);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  async listWithPublicProducts(): Promise<Dish[]> {
    try {
      const rows = await this.db.client.dish.findMany({
        where: {
          isActive: true,
          products: {
            some: {
              orderType: 'cooked',
              status: 'published',
              isAvailable: true,
              vendor: { is: { status: 'active' } },
              category: { is: { isActive: true } },
            },
          },
        },
        orderBy: [...NAME_ORDER],
      });
      return rows.map(toDish);
    } catch (error) {
      mapPrismaError(error);
    }
  }
}

/** DISH_NAME_TAKEN (with the field) for a name index violation; mapPrismaError otherwise. */
function rethrowNameTaken(error: unknown): never {
  try {
    mapPrismaError(error);
  } catch (mapped) {
    const details: unknown =
      mapped instanceof AppError && mapped.code === ErrorCode.CONFLICT
        ? mapped.details
        : undefined;
    const constraint =
      typeof details === 'object' &&
      details !== null &&
      'constraint' in details &&
      typeof details.constraint === 'string'
        ? details.constraint
        : undefined;
    const field =
      constraint !== undefined && Object.hasOwn(NAME_KEYS, constraint)
        ? NAME_KEYS[constraint]
        : undefined;
    if (field !== undefined) {
      throw new AppError(ErrorCode.DISH_NAME_TAKEN, {
        details: { field },
        cause: error,
      });
    }
    throw mapped;
  }
}
