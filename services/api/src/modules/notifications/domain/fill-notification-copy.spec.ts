import { fillNotificationCopy } from './fill-notification-copy';

describe('fillNotificationCopy', () => {
  it('fills the keys the event carries and leaves the others as written', () => {
    expect(
      fillNotificationCopy(
        { title: 'مندوب {courierName}', body: '{courierName} يوصل في {date}' },
        { courierName: 'سالم' },
      ),
    ).toEqual({ title: 'مندوب سالم', body: 'سالم يوصل في {date}' });
  });
});
