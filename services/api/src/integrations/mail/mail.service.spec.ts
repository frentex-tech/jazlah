import { Logger } from '@nestjs/common';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { MailConfig } from '@config/mail-config.type';
import { FakeMailProvider } from './testing';
import {
  MailConfigurationError,
  MailError,
  MailNotSentError,
} from './mail.errors';
import { MailService } from './mail.service';

const CONFIG: MailConfig = {
  from: 'Jazlah <no-reply@example.com>',
  providerTimeoutMs: 1_000,
  resend: { apiKey: undefined, endpoint: 'https://api.resend.com' },
};
const MESSAGE = {
  to: 'customer@example.com',
  subject: 'Your receipt',
  text: 'secret body that must never be logged',
};

function setup(...names: string[]) {
  const providers = names.map((name) => new FakeMailProvider(name));
  return { service: new MailService(providers, CONFIG), providers };
}

async function notSent(promise: Promise<unknown>): Promise<MailNotSentError> {
  const error = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(MailNotSentError);
  return error as MailNotSentError;
}

describe('MailService', () => {
  let logs: jest.SpyInstance[];

  beforeEach(() => {
    logs = (['log', 'warn', 'error'] as const).map((level) =>
      jest.spyOn(Logger.prototype, level).mockImplementation(),
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('sends through the first provider and tries no other', async () => {
    const { service, providers } = setup('first', 'second');

    await expect(service.send(MESSAGE)).resolves.toEqual({
      provider: 'first',
      messageId: 'first-1',
    });
    expect(providers[0]?.sent).toEqual([MESSAGE]);
    expect(providers[1]?.calls).toEqual([]);
  });

  it('moves to the next provider on a retryable failure', async () => {
    const { service, providers } = setup('first', 'second');
    providers[0]?.failNext(new MailError('throttled'));

    await expect(service.send(MESSAGE)).resolves.toMatchObject({
      provider: 'second',
    });
  });

  it('stops on a non-retryable failure, logged at error when misconfigured', async () => {
    const { service, providers } = setup('first', 'second');
    providers[0]?.failNext(new MailError('provider-misconfigured'));

    const error = await notSent(service.send(MESSAGE));

    expect(error.retryable).toBe(false);
    expect(error.code).toBe(ErrorCode.INTERNAL_ERROR);
    expect(providers[1]?.calls).toEqual([]);
    expect(logs[2]).toHaveBeenCalledTimes(1);
  });

  it('treats an error the provider did not map as retryable', async () => {
    const { service, providers } = setup('first', 'second');
    providers[0]?.failNext(new Error('socket hang up'));

    await expect(service.send(MESSAGE)).resolves.toMatchObject({
      provider: 'second',
    });
  });

  it('fails with every provider’s failure when all fail', async () => {
    const { service, providers } = setup('first', 'second');
    providers[0]?.failNext(new MailError('unavailable'));
    providers[1]?.failNext(new MailError('throttled'));

    const error = await notSent(service.send(MESSAGE));

    expect(
      error.failures.map(({ provider, error: cause }) => [
        provider,
        cause.reason,
      ]),
    ).toEqual([
      ['first', 'unavailable'],
      ['second', 'throttled'],
    ]);
    expect(error.code).toBe(ErrorCode.SERVICE_UNAVAILABLE);
  });

  it('gives up on a provider after the timeout, aborts its call, and tries the next', async () => {
    jest.useFakeTimers();
    const { service, providers } = setup('first', 'second');
    providers[0]?.hangNext();

    const sending = service.send(MESSAGE);
    await jest.advanceTimersByTimeAsync(CONFIG.providerTimeoutMs);

    await expect(sending).resolves.toMatchObject({ provider: 'second' });
    expect(providers[0]?.aborted).toBe(1);
  });

  it.each([
    ['a malformed recipient', { to: 'Name <a@example.com>' }],
    ['an empty subject', { subject: ' ' }],
    ['an empty text', { text: '' }],
  ])('refuses %s before calling any provider', async (_, change) => {
    const { service, providers } = setup('first');

    await expect(service.send({ ...MESSAGE, ...change })).rejects.toMatchObject(
      { reason: 'invalid-message' },
    );
    expect(providers[0]?.calls).toEqual([]);
  });

  it('refuses to start with no provider', () => {
    expect(() => new MailService([], CONFIG)).toThrow(MailConfigurationError);
  });

  it('never logs the recipient, subject or body', async () => {
    const { service, providers } = setup('first', 'second');
    providers[0]?.failNext(new MailError('unavailable'));
    await service.send(MESSAGE);

    const logged = JSON.stringify(logs.map((spy): unknown => spy.mock.calls));
    expect(logged).not.toContain(MESSAGE.to);
    expect(logged).not.toContain(MESSAGE.subject);
    expect(logged).not.toContain(MESSAGE.text);
  });
});
