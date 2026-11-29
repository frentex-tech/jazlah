import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { Coupon } from '../coupon.type';
import type { CouponListFilter } from '../coupon-list-filter.type';
import { couponStatusOf } from '../coupon-status-of';
import type { CouponUsage } from '../coupon-usage.type';
import type { CouponUses } from '../coupon-uses.type';
import type { NewCoupon } from '../new-coupon.type';
import type { CouponRepository } from '../ports/coupon.repository.port';
import type { RedemptionToRecord } from '../redemption-to-record.type';

/** A use as kept by the fake, with its order's status (a cancelled order's use does not count). */
type StoredRedemption = RedemptionToRecord & { orderStatus: string };

/**
 * CouponRepository in memory (unit tests only): ids are counters, codes unique
 * (COUPON_CODE_TAKEN, as the database's `coupons_code_key`), uses count while their
 * order is not cancelled. `locks` counts the row locks taken; `rows` and `redemptions`
 * are replaced on every write, so a fake transaction can put them back.
 */
export class InMemoryCouponRepository implements CouponRepository {
  rows: readonly Coupon[] = [];
  redemptions: readonly StoredRedemption[] = [];
  locks = 0;
  private nextId = 1;

  constructor(private readonly now: () => Date = () => new Date(0)) {}

  /** A use of `couponId` by `userId` whose order is in `orderStatus`. */
  addUse(
    couponId: string,
    userId: string,
    halalas: number,
    orderStatus = 'new',
  ): void {
    this.redemptions = [
      ...this.redemptions,
      {
        couponId,
        userId,
        orderId: `order-${this.redemptions.length + 1}`,
        discount: Money.of(halalas),
        orderStatus,
      },
    ];
  }

  list(
    filter: CouponListFilter,
    now: Date,
    page: PageRequest,
  ): Promise<Page<Coupon>> {
    return Promise.resolve(
      keysetPage(
        this.rows.filter(
          (coupon) =>
            (filter.status === undefined ||
              couponStatusOf(coupon, now) === filter.status) &&
            (filter.q === undefined ||
              coupon.code.includes(filter.q.toUpperCase())),
        ),
        page,
      ),
    );
  }

  findById(id: string): Promise<Coupon | null> {
    return Promise.resolve(this.rows.find((row) => row.id === id) ?? null);
  }

  findByCode(code: string): Promise<Coupon | null> {
    return Promise.resolve(this.rows.find((row) => row.code === code) ?? null);
  }

  lockById(id: string): Promise<Coupon | null> {
    this.locks += 1;
    return this.findById(id);
  }

  lockByCode(code: string): Promise<Coupon | null> {
    this.locks += 1;
    return this.findByCode(code);
  }

  create(coupon: NewCoupon): Promise<Coupon> {
    this.assertCodeFree(coupon.code, null);
    const at = new Date(this.now().getTime() + this.nextId);
    const saved: Coupon = {
      ...coupon,
      id: `00000000-0000-4000-8000-${String(this.nextId++).padStart(12, '0')}`,
      createdAt: at,
      updatedAt: at,
    };
    this.rows = [...this.rows, saved];
    return Promise.resolve(saved);
  }

  update(id: string, coupon: NewCoupon): Promise<void> {
    this.assertCodeFree(coupon.code, id);
    this.rows = this.rows.map((row) =>
      row.id === id ? { ...row, ...coupon, updatedAt: this.now() } : row,
    );
    return Promise.resolve();
  }

  usesOf(couponId: string, userId: string): Promise<CouponUses> {
    const live = this.live(couponId);
    return Promise.resolve({
      total: live.length,
      byUser: live.filter((use) => use.userId === userId).length,
    });
  }

  usageCounts(couponIds: readonly string[]): Promise<Map<string, number>> {
    return Promise.resolve(
      new Map(
        couponIds
          .map((id): [string, number] => [id, this.live(id).length])
          .filter(([, count]) => count > 0),
      ),
    );
  }

  usageOf(couponId: string): Promise<CouponUsage> {
    const live = this.live(couponId);
    return Promise.resolve({
      uses: live.length,
      distinctCustomers: new Set(live.map((use) => use.userId)).size,
      totalDiscount: Money.sum(live.map((use) => use.discount)),
    });
  }

  recordRedemption(redemption: RedemptionToRecord): Promise<void> {
    this.redemptions = [
      ...this.redemptions,
      { ...redemption, orderStatus: 'new' },
    ];
    return Promise.resolve();
  }

  private live(couponId: string): StoredRedemption[] {
    return this.redemptions.filter(
      (use) => use.couponId === couponId && use.orderStatus !== 'cancelled',
    );
  }

  private assertCodeFree(code: string, exceptId: string | null): void {
    if (this.rows.some((row) => row.code === code && row.id !== exceptId)) {
      throw new AppError(ErrorCode.COUPON_CODE_TAKEN);
    }
  }
}
