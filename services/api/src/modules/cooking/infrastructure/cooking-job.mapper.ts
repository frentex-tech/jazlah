import { Money } from '@common/money/money';
import type { CookingJob } from '../domain/cooking-job.type';
import type { CookingJobRow } from './cooking-job-row.type';
import {
  COOKING_ADDRESS_SNAPSHOT_SCHEMA,
  COOKING_VENDOR_SNAPSHOT_SCHEMA,
} from './cooking-order-snapshots.schema';

/** Rows of `cooking_jobs` (and what they are read with) as the domain's `CookingJob`; Riyadh days as `yyyy-MM-dd`. */
export const CookingJobMapper = {
  toJob(row: CookingJobRow): CookingJob {
    const address = COOKING_ADDRESS_SNAPSHOT_SCHEMA.parse(
      row.order.addressSnapshot ?? null,
    );
    return {
      id: row.id,
      orderId: row.orderId,
      order: {
        number: row.order.number,
        status: row.order.status,
        orderType: row.order.orderType,
        notes: row.order.notes,
        vendorName: COOKING_VENDOR_SNAPSHOT_SCHEMA.parse(
          row.order.vendorSnapshot,
        ).name,
        location: address?.location ?? null,
        preparingAt: row.order.history[0]?.createdAt ?? null,
      },
      kitchen:
        row.kitchen === null
          ? null
          : {
              id: row.kitchen.id,
              name: { ar: row.kitchen.nameAr, en: row.kitchen.nameEn },
            },
      status: row.status,
      assignedBy: row.assignedBy,
      dueAt: row.dueAt,
      dueDate: CookingJobMapper.toCalendarDate(row.dueDate),
      quantity: row.quantity,
      meatCourier:
        row.meatCourierName === null || row.meatCourierPhone === null
          ? null
          : { name: row.meatCourierName, phone: row.meatCourierPhone },
      timestamps: {
        assignedAt: row.assignedAt,
        meatPreparingAt: row.meatPreparingAt,
        meatSentAt: row.meatSentAt,
        meatReceivedAt: row.meatReceivedAt,
        cookingAt: row.cookingAt,
        readyAt: row.readyAt,
        pickedUpAt: row.pickedUpAt,
        deliveredAt: row.deliveredAt,
        cancelledAt: row.cancelledAt,
      },
      items: row.items.map((item) => ({
        orderItemId: item.orderItemId,
        dishId: item.dishId,
        dishName: { ar: item.dishNameAr, en: item.dishNameEn },
        quantity: item.quantity,
        servings: item.servings,
        dishCost: Money.of(item.dishCostHalalas),
        notes: item.notes,
      })),
    };
  },

  /** A `@db.Date` column as the Riyadh day it holds. */
  toCalendarDate(date: Date): string {
    return date.toISOString().slice(0, 10);
  },

  /** A Riyadh day for a `@db.Date` column. */
  fromCalendarDate(date: string): Date {
    return new Date(`${date}T00:00:00Z`);
  },
};
