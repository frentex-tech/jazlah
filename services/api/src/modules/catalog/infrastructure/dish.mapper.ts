import { Money } from '@common/money/money';
import type { Dish as DishRow } from '@infra/database/generated/prisma/client';
import type { Dish } from '../domain/dish.type';

/** A dishes row as the domain's dish. */
export function toDish(row: DishRow): Dish {
  return {
    id: row.id,
    name: { ar: row.nameAr, en: row.nameEn },
    servesPeople: row.servesPeople,
    cost: Money.of(row.costHalalas),
    isActive: row.isActive,
    createdAt: row.createdAt,
  };
}
