import { SmsService, SmsError } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { PushService } from '@integrations/push';
import { FakePushProvider } from '@integrations/push/testing';
import { InMemoryNotificationDeliveryRepository } from '../domain/fakes/in-memory-notification-delivery.repository.fake';
import type { DeliveryAttempt } from '../domain/delivery-attempt.type';
import { SendNotificationUseCase } from './send-notification.use-case';
const at = new Date('2026-12-02T10:00:00Z');
function setup() {
  const repo = new InMemoryNotificationDeliveryRepository();
  const fake = new FakePushProvider();
  const sms = new FakeSmsProvider();
  const service = new SendNotificationUseCase(
    repo,
    new PushService(fake),
    new SmsService([sms], {
      deploymentEnv: 'development',
      providers: ['log'],
      providerTimeoutMs: 100,
      twilio: {
        accountSid: undefined,
        authToken: undefined,
        messagingServiceSid: undefined,
        verifyServiceSid: undefined,
        endpoint: 'https://api.twilio.com/2010-04-01',
        verifyEndpoint: 'https://verify.twilio.com/v2',
      },
    }),
  );
  const attempt: DeliveryAttempt = {
    id: 'one',
    deviceId: 'device-one',
    userId: 'user',
    leaseUntil: at,
    attempts: 1,
    channel: 'push',
    destination: 'test-registration-one',
    title: 'Order ready',
    body: 'Your order is ready.',
    target: { route: 'order', id: 'order' },
    notificationId: 'notification',
  };
  repo.attempts.set('one', attempt);
  return { repo, fake, sms, service, attempt };
}
const signal = new AbortController().signal;
describe('SendNotificationUseCase', () => {
  it('does not resend an accepted device when a different device fails and retries', async () => {
    const { repo, fake, service, attempt } = setup();
    repo.attempts.set('two', {
      ...attempt,
      id: 'two',
      deviceId: 'device-two',
      destination: 'test-registration-two',
    });
    fake.failures.set('test-registration-two', {
      destination: 'test-registration-two',
      accepted: false,
      reason: 'unavailable',
      retryable: true,
    });
    await service.execute('one', signal);
    await service.execute('two', signal);
    expect(repo.outcomes.get('one')?.status).toBe('sent');
    expect(repo.outcomes.get('two')?.status).toBe('pending');
    fake.failures.clear();
    await service.execute('one', signal);
    await service.execute('two', signal);
    expect(fake.calls.map((call) => call.destinations)).toEqual([
      ['test-registration-one'],
      ['test-registration-two'],
      ['test-registration-two'],
    ]);
  });
  it('sends the target as the push data, for an order and for a charity batch', async () => {
    const { repo, fake, service, attempt } = setup();
    repo.attempts.set('two', {
      ...attempt,
      id: 'two',
      target: { route: 'charity', id: 'sacrifice' },
    });
    await service.execute('one', signal);
    await service.execute('two', signal);
    expect(fake.calls.map((call) => call.data)).toEqual([
      { route: 'order', id: 'order' },
      { route: 'charity', id: 'sacrifice' },
    ]);
  });
  it('removes an invalid destination and records a permanent failure', async () => {
    const { repo, fake, service, attempt } = setup();
    fake.failures.set('test-registration-one', {
      destination: 'test-registration-one',
      accepted: false,
      reason: 'invalid-destination',
      retryable: false,
    });
    await service.execute('one', signal);
    repo.attempts.set('two', {
      ...attempt,
      id: 'two',
      deviceId: 'device-two',
      destination: 'test-registration-two',
    });
    await service.execute('two', signal);
    expect(repo.outcomes.get('two')?.status).toBe('sent');
    expect(repo.removed).toEqual(['device-one']);
    expect(repo.outcomes.get('one')?.status).toBe('failed');
  });
  it('records a misconfigured push provider as terminal on the first attempt', async () => {
    const { repo, fake, service, attempt } = setup();
    fake.failures.set(attempt.destination, {
      destination: attempt.destination,
      accepted: false,
      reason: 'misconfigured',
      retryable: false,
    });
    await service.execute('one', signal);
    await service.execute('one', signal);
    expect(repo.outcomes.get('one')).toMatchObject({
      status: 'failed',
      reason: 'misconfigured',
    });
    expect(fake.calls).toHaveLength(1);
  });
  it('ignores a mismatched invalid destination without removing the attempted token', async () => {
    const { repo, fake, service, attempt } = setup();
    fake.failures.set(attempt.destination, {
      destination: 'different-token',
      accepted: false,
      reason: 'invalid-destination',
      retryable: false,
    });
    await service.execute('one', signal);
    expect(repo.removed).toEqual([]);
    expect(repo.outcomes.get('one')).toMatchObject({
      status: 'pending',
      reason: 'unavailable',
    });
  });
  it('does not resend a successful SMS because push failed', async () => {
    const { repo, sms, fake, service, attempt } = setup();
    repo.attempts.set('sms', {
      ...attempt,
      id: 'sms',
      channel: 'sms',
      destination: '+966500000001',
    });
    fake.failures.set(attempt.destination, {
      destination: attempt.destination,
      accepted: false,
      reason: 'unavailable',
      retryable: true,
    });
    await service.execute('sms', signal);
    await service.execute('one', signal);
    await service.execute('sms', signal);
    expect(sms.calls).toHaveLength(1);
  });
  it('records a misconfigured SMS provider as terminal on the first attempt', async () => {
    const { repo, sms, service, attempt } = setup();
    repo.attempts.set('one', {
      ...attempt,
      channel: 'sms',
      destination: '+966500000001',
    });
    sms.failNext(new SmsError('provider-misconfigured'));
    await service.execute('one', signal);
    await service.execute('one', signal);
    expect(repo.outcomes.get('one')).toMatchObject({
      status: 'failed',
      reason: 'provider-misconfigured',
    });
    expect(sms.calls).toHaveLength(1);
  });
  it('waits until the provider retry deadline when it exceeds the local backoff', async () => {
    const { repo, fake, service, attempt } = setup();
    const retryAfterAt = Date.now() + 600_000;
    fake.failures.set(attempt.destination, {
      destination: attempt.destination,
      accepted: false,
      reason: 'throttled',
      retryable: true,
      retryAfterAt,
    });
    await service.execute('one', signal);
    expect(repo.outcomes.get('one')).toMatchObject({
      status: 'pending',
      nextAttemptAt: new Date(retryAfterAt),
    });
  });
  it('terminates on the fifth retryable attempt', async () => {
    const { repo, sms, service, attempt } = setup();
    repo.attempts.set('one', {
      ...attempt,
      channel: 'sms',
      attempts: 5,
      destination: '+966500000001',
    });
    sms.failNext(new SmsError('unavailable'));
    await service.execute('one', signal);
    expect(repo.outcomes.get('one')?.status).toBe('failed');
  });
});
