import { Logger } from '@nestjs/common';
import { LogPushProvider } from './log.provider';
it('logs only safe counts and ids, without content or tokens', async () => {
  const log = jest
    .spyOn(Logger.prototype, 'log')
    .mockImplementation(() => undefined);
  try {
    await new LogPushProvider().send({
      notificationId: 'internal-id',
      destinations: ['opaque-test-registration'],
      title: 'private-title',
      body: 'private-body',
      data: { route: 'order', id: 'order-id' },
    });
    const text = JSON.stringify(log.mock.calls);
    expect(text).toContain('internal-id');
    for (const value of [
      'opaque-test-registration',
      'private-title',
      'private-body',
    ])
      expect(text).not.toContain(value);
  } finally {
    log.mockRestore();
  }
});
