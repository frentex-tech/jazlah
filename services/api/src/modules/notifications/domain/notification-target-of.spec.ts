import { AppError } from '@common/errors/app-error';
import { notificationTargetOf } from './notification-target-of';
describe('notificationTargetOf', () => {
  it('opens the order when the notification is about one', () => {
    expect(notificationTargetOf('order-1', null)).toEqual({
      route: 'order',
      id: 'order-1',
    });
  });
  it('opens the batch when the notification is about a charity sacrifice', () => {
    expect(notificationTargetOf(null, 'sacrifice-1')).toEqual({
      route: 'charity',
      id: 'sacrifice-1',
    });
  });
  it('never answers without an id', () => {
    expect(() => notificationTargetOf(null, null)).toThrow(AppError);
  });
});
