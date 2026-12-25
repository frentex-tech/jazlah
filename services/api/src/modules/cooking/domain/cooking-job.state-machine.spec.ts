import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  assertCookingJobAction,
  cookingJobOnAssign,
  cookingJobOnOrder,
  kitchenStepTarget,
} from './cooking-job.state-machine';
import { InMemoryCookingJobs } from './fakes/in-memory-cooking-jobs.fake';

const at = new Date('2026-12-24T09:00:00.000Z');

describe('cooking job state machine', () => {
  it('refuses an action from a status it does not start from, with the status and the action', () => {
    expect(() => assertCookingJobAction('ready', 'reschedule')).toThrow(
      expect.objectContaining({
        code: ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
        details: { status: 'ready', action: 'reschedule' },
      }) as AppError,
    );
    expect(() =>
      assertCookingJobAction('meat_preparing', 'meat-sent'),
    ).not.toThrow();
  });

  it('moves a kitchen step, answers null on a replay and refuses a skipped step', () => {
    expect(kitchenStepTarget('meat_sent', 'received')).toBe('received');
    expect(kitchenStepTarget('meat_sent', 'start')).toBe('cooking');
    expect(kitchenStepTarget('cooking', 'start')).toBeNull();
    expect(kitchenStepTarget('ready', 'ready')).toBeNull();
    expect(() => kitchenStepTarget('assigned', 'ready')).toThrow(AppError);
  });

  it('follows the order: preparing starts the meat, picked up and delivered stamp, cancel cancels', () => {
    expect(cookingJobOnOrder({ status: 'assigned' }, 'preparing', at)).toEqual({
      status: 'meat_preparing',
      meatPreparingAt: at,
    });
    expect(
      cookingJobOnOrder({ status: 'unassigned' }, 'preparing', at),
    ).toBeNull();
    expect(cookingJobOnOrder({ status: 'ready' }, 'picked_up', at)).toEqual({
      status: 'picked_up',
      pickedUpAt: at,
    });
    expect(cookingJobOnOrder({ status: 'picked_up' }, 'delivered', at)).toEqual(
      {
        deliveredAt: at,
      },
    );
    expect(cookingJobOnOrder({ status: 'cooking' }, 'cancelled', at)).toEqual({
      status: 'cancelled',
      cancelledAt: at,
    });
    expect(
      cookingJobOnOrder({ status: 'picked_up' }, 'cancelled', at),
    ).toBeNull();
    expect(
      cookingJobOnOrder({ status: 'assigned' }, 'accepted', at),
    ).toBeNull();
  });

  it('stamps a late assignment’s meat at the order’s move to preparing, else now (QA KIT-2)', () => {
    const preparingAt = new Date('2026-12-24T06:00:00.000Z');
    const job = (orderPreparingAt: Date | null) => ({
      status: 'unassigned' as const,
      order: InMemoryCookingJobs.order({
        status: 'preparing',
        preparingAt: orderPreparingAt,
      }),
      timestamps: InMemoryCookingJobs.emptyTimestamps(),
    });
    expect(cookingJobOnAssign(job(preparingAt), at)).toEqual({
      status: 'meat_preparing',
      meatPreparingAt: preparingAt,
    });
    expect(cookingJobOnAssign(job(null), at)).toEqual({
      status: 'meat_preparing',
      meatPreparingAt: at,
    });
  });
});
