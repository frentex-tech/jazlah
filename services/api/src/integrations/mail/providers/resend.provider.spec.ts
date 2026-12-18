import { Logger } from '@nestjs/common';
import type { MailConfig } from '@config/mail-config.type';
import type { MailFailureReason } from '../mail.types';
import { ResendMailProvider } from './resend.provider';

// A synthetic key for the HTTP stub; never a real Resend key.
const CONFIG: MailConfig = {
  from: 'Jazlah <no-reply@example.com>',
  providerTimeoutMs: 500,
  resend: { apiKey: 're_test_0000', endpoint: 'https://api.resend.com' },
};
const MESSAGE = {
  to: 'customer@example.com',
  subject: 'Your receipt',
  text: 'body that must never be logged',
};

describe('ResendMailProvider', () => {
  let http: jest.SpyInstance;
  let logs: jest.SpyInstance[];
  const signal = new AbortController().signal;

  beforeEach(() => {
    http = jest.spyOn(globalThis, 'fetch');
    logs = (['log', 'warn', 'error'] as const).map((level) =>
      jest.spyOn(Logger.prototype, level).mockImplementation(),
    );
  });

  afterEach(() => jest.restoreAllMocks());

  const answer = (status: number, body: unknown) =>
    http.mockResolvedValue(new Response(JSON.stringify(body), { status }));

  it('posts JSON with the Bearer key and the sender; returns the id', async () => {
    answer(200, { id: '49a3999c-0ce1-4ea6-ab68-afcd6dc2e794' });

    await expect(
      new ResendMailProvider(CONFIG).send(
        { ...MESSAGE, html: '<p>hi</p>', idempotencyKey: 'receipt-1' },
        signal,
      ),
    ).resolves.toEqual({
      provider: 'resend',
      messageId: '49a3999c-0ce1-4ea6-ab68-afcd6dc2e794',
    });
    const [url, request] = http.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect(request.method).toBe('POST');
    expect(request.headers).toEqual({
      Authorization: 'Bearer re_test_0000',
      'Content-Type': 'application/json',
      'Idempotency-Key': 'receipt-1',
    });
    expect(JSON.parse(request.body as string)).toEqual({
      from: CONFIG.from,
      to: [MESSAGE.to],
      subject: MESSAGE.subject,
      text: MESSAGE.text,
      html: '<p>hi</p>',
    });
    expect(request.signal).toBe(signal);
  });

  it('sends no Idempotency-Key or html when the message has none', async () => {
    answer(200, { id: 'x' });
    await new ResendMailProvider(CONFIG).send(MESSAGE, signal);

    const [, request] = http.mock.calls[0] as [string, RequestInit];
    expect(request.headers).not.toHaveProperty('Idempotency-Key');
    expect(JSON.parse(request.body as string)).not.toHaveProperty('html');
  });

  it.each<[number, string | undefined, MailFailureReason, boolean]>([
    [401, 'missing_api_key', 'provider-misconfigured', false],
    [401, 'validation_error', 'provider-misconfigured', false],
    [403, 'restricted_api_key', 'provider-misconfigured', false],
    [403, 'suspended_api_key', 'provider-misconfigured', false],
    [403, 'invalid_permission', 'provider-misconfigured', false],
    [403, 'validation_error', 'sender-rejected', false],
    [400, 'validation_error', 'invalid-message', false],
    [400, 'invalid_idempotency_key', 'invalid-message', false],
    [409, 'invalid_idempotent_request', 'invalid-message', false],
    [422, 'missing_required_field', 'invalid-message', false],
    [422, 'invalid_attachment', 'invalid-message', false],
    [409, 'concurrent_idempotent_requests', 'throttled', true],
    [429, 'rate_limit_exceeded', 'throttled', true],
    [429, 'daily_quota_exceeded', 'quota-exceeded', false],
    [429, 'monthly_quota_exceeded', 'quota-exceeded', false],
    [500, 'application_error', 'unavailable', true],
    [503, 'service_unavailable', 'unavailable', true],
    [503, 'dns_lookup_failed', 'unavailable', true],
    [418, undefined, 'unknown', true],
  ])(
    'maps %i %s to %s (retryable: %s)',
    async (status, name, reason, retryable) => {
      answer(status, name === undefined ? {} : { name, message: 'x' });

      await expect(
        new ResendMailProvider(CONFIG).send(MESSAGE, signal),
      ).rejects.toMatchObject({ reason, retryable });
    },
  );

  it('maps a lost connection to unavailable, and an aborted call to timeout', async () => {
    http.mockRejectedValue(new TypeError('fetch failed'));
    await expect(
      new ResendMailProvider(CONFIG).send(MESSAGE, signal),
    ).rejects.toMatchObject({ reason: 'unavailable' });

    const aborted = new AbortController();
    aborted.abort();
    await expect(
      new ResendMailProvider(CONFIG).send(MESSAGE, aborted.signal),
    ).rejects.toMatchObject({ reason: 'timeout' });
  });

  it('refuses to send without a key or sender, calling nothing', async () => {
    await expect(
      new ResendMailProvider({
        ...CONFIG,
        resend: { ...CONFIG.resend, apiKey: undefined },
      }).send(MESSAGE, signal),
    ).rejects.toMatchObject({ reason: 'provider-misconfigured' });
    expect(http).not.toHaveBeenCalled();
  });

  it('logs a refusal without the key, recipient or body', async () => {
    answer(422, { name: 'missing_required_field', message: MESSAGE.to });
    await new ResendMailProvider(CONFIG).send(MESSAGE, signal).catch(() => {});

    const logged = JSON.stringify(logs.map((spy): unknown => spy.mock.calls));
    expect(logged).toContain('missing_required_field');
    expect(logged).not.toContain('re_test_0000');
    expect(logged).not.toContain(MESSAGE.to);
    expect(logged).not.toContain(MESSAGE.text);
  });
});
