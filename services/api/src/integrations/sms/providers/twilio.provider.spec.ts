import { Logger } from '@nestjs/common';
import type { SmsConfig } from '@config/sms-config.type';
import { SmsService } from '../sms.service';
import { TwilioSmsProvider } from './twilio.provider';

// Synthetic values constructed for HTTP stubs; never real Twilio credentials.
const CONFIG: SmsConfig = {
  deploymentEnv: 'development',
  providers: ['twilio'],
  providerTimeoutMs: 500,
  twilio: {
    accountSid: `AC${'0'.repeat(32)}`,
    authToken: '0'.repeat(32),
    messagingServiceSid: `MG${'0'.repeat(32)}`,
    verifyServiceSid: undefined,
    endpoint: 'https://api.twilio.com/2010-04-01',
    verifyEndpoint: 'https://verify.twilio.com/v2',
  },
};
const SID = `SM${'0'.repeat(32)}`;
const MESSAGE = {
  to: '+966512345678',
  text: 'test message that must never be logged',
};

describe('TwilioSmsProvider', () => {
  let http: jest.SpyInstance;
  let logs: jest.SpyInstance[];
  let provider: TwilioSmsProvider;
  beforeEach(() => {
    http = jest.spyOn(globalThis, 'fetch');
    logs = ['log', 'warn', 'error'].map((level) =>
      jest
        .spyOn(Logger.prototype, level as 'log' | 'warn' | 'error')
        .mockImplementation(),
    );
    provider = new TwilioSmsProvider(CONFIG);
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('posts once with form encoding, Basic auth, MessagingServiceSid and no From; returns and logs SID', async () => {
    http.mockResolvedValue(
      new Response(
        JSON.stringify({ sid: SID, status: 'accepted', error_code: null }),
        { status: 201 },
      ),
    );
    await expect(
      new SmsService([provider], CONFIG).send(MESSAGE),
    ).resolves.toEqual({ provider: 'twilio', messageId: SID });
    expect(http).toHaveBeenCalledTimes(1);
    const [url, request] = http.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      `${CONFIG.twilio.endpoint}/Accounts/${CONFIG.twilio.accountSid}/Messages.json`,
    );
    expect(request.method).toBe('POST');
    expect(request.headers).toEqual({
      Authorization: `Basic ${Buffer.from(`${CONFIG.twilio.accountSid}:${CONFIG.twilio.authToken}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    });
    expect(request.body).toBeInstanceOf(URLSearchParams);
    expect(Object.fromEntries(request.body as URLSearchParams)).toEqual({
      To: MESSAGE.to,
      Body: MESSAGE.text,
      MessagingServiceSid: CONFIG.twilio.messagingServiceSid,
    });
    expect(request.signal).toBeInstanceOf(AbortSignal);
    expect(logs[0]).toHaveBeenCalledWith(
      expect.objectContaining({ messageId: SID, to: '+966*******78' }),
      'SMS sent',
    );
  });

  it.each([
    [400, 21211, 'invalid-number', false],
    [400, 21614, 'invalid-number', false],
    [400, 30003, 'invalid-number', false],
    [400, 30005, 'invalid-number', false],
    [400, 21610, 'invalid-number', false],
    [400, 21408, 'sender-rejected', false],
    [400, 21606, 'sender-rejected', false],
    [400, 21612, 'sender-rejected', false],
    [400, 30007, 'invalid-message', false],
    [400, 20003, 'provider-misconfigured', false],
    [401, undefined, 'provider-misconfigured', false],
    [403, undefined, 'provider-misconfigured', false],
    [429, undefined, 'throttled', true],
    [400, 20429, 'throttled', true],
    [500, undefined, 'unavailable', true],
    [503, undefined, 'unavailable', true],
    [400, 99999, 'unknown', true],
    [400, undefined, 'unknown', true],
  ])(
    'maps HTTP %s / code %s to %s',
    async (status, code, reason, retryable) => {
      http.mockResolvedValue(
        new Response(JSON.stringify({ code, message: MESSAGE.text }), {
          status: Number(status),
        }),
      );
      await expect(
        provider.send(MESSAGE, new AbortController().signal),
      ).rejects.toMatchObject({
        reason,
        retryable,
        code: retryable ? 'SERVICE_UNAVAILABLE' : 'INTERNAL_ERROR',
      });
      expect(http).toHaveBeenCalledTimes(1);
      expect(
        logs[reason === 'provider-misconfigured' ? 2 : 1],
      ).toHaveBeenCalledWith(
        expect.objectContaining({ errorCode: code, reason }),
        'Twilio SMS rejected',
      );
    },
  );

  it.each([201, 400, 503])(
    'handles malformed response at HTTP %s without accepting it',
    async (status) => {
      http.mockResolvedValue(new Response('not JSON', { status }));
      await expect(
        provider.send(MESSAGE, new AbortController().signal),
      ).rejects.toMatchObject({
        reason: status >= 500 ? 'unavailable' : 'unknown',
        retryable: true,
      });
    },
  );

  it('maps network failure without retaining its potentially sensitive cause', async () => {
    http.mockRejectedValue(
      new Error(`${MESSAGE.text} ${MESSAGE.to} ${CONFIG.twilio.authToken}`),
    );
    await expect(
      provider.send(MESSAGE, new AbortController().signal),
    ).rejects.toMatchObject({
      reason: 'unavailable',
      retryable: true,
      cause: undefined,
    });
  });

  it('honors SMS_PROVIDER_TIMEOUT_MS and aborts the one request', async () => {
    jest.useFakeTimers();
    let signal: AbortSignal | null | undefined;
    http.mockImplementation((_url: string, request: RequestInit) => {
      signal = request.signal;
      return new Promise<Response>((_resolve, reject) =>
        signal?.addEventListener('abort', () => reject(new Error('aborted'))),
      );
    });
    const pending = expect(
      new SmsService([provider], CONFIG).send(MESSAGE),
    ).rejects.toMatchObject({
      retryable: true,
      failures: [{ error: { reason: 'timeout' } }],
    });
    await jest.advanceTimersByTimeAsync(CONFIG.providerTimeoutMs);
    await pending;
    expect(signal?.aborted).toBe(true);
    expect(http).toHaveBeenCalledTimes(1);
  });

  it('maps an aborted request to retryable timeout', async () => {
    const controller = new AbortController();
    controller.abort();
    http.mockRejectedValue(new Error('aborted'));
    await expect(
      provider.send(MESSAGE, controller.signal),
    ).rejects.toMatchObject({ reason: 'timeout', retryable: true });
  });

  it('never logs credentials, authorization, text, full phone or raw vendor errors', async () => {
    const authorization = Buffer.from(
      `${CONFIG.twilio.accountSid}:${CONFIG.twilio.authToken}`,
    ).toString('base64');
    const sensitive = `${MESSAGE.text} ${MESSAGE.to} ${CONFIG.twilio.accountSid} ${CONFIG.twilio.authToken} ${authorization}`;
    http.mockResolvedValueOnce(
      new Response(JSON.stringify({ code: 20003, message: sensitive }), {
        status: 401,
      }),
    );
    await expect(
      new SmsService([provider], CONFIG).send(MESSAGE),
    ).rejects.toMatchObject({ retryable: false });
    http.mockRejectedValueOnce(new Error(sensitive));
    await expect(
      new SmsService([provider], CONFIG).send(MESSAGE),
    ).rejects.toMatchObject({ retryable: true });
    const logged = JSON.stringify(logs.map((log) => log.mock.calls as unknown));
    for (const value of [
      MESSAGE.text,
      MESSAGE.to,
      CONFIG.twilio.accountSid,
      CONFIG.twilio.authToken,
      authorization,
    ])
      expect(logged).not.toContain(value);
    expect(logged).toContain('20003');
  });
});
