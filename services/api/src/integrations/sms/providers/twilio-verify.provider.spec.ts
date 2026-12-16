import { Logger } from '@nestjs/common';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { SmsConfig } from '@config/sms-config.type';
import { SmsError } from '../sms.errors';
import { TwilioVerifyProvider } from './twilio-verify.provider';

// Synthetic values constructed for HTTP stubs; never real Twilio credentials.
const CONFIG: SmsConfig = {
  deploymentEnv: 'development',
  providers: ['log'],
  providerTimeoutMs: 500,
  twilio: {
    accountSid: `AC${'0'.repeat(32)}`,
    authToken: '0'.repeat(32),
    messagingServiceSid: undefined,
    verifyServiceSid: `VA${'1'.repeat(32)}`,
    endpoint: 'https://api.twilio.com/2010-04-01',
    verifyEndpoint: 'https://verify.twilio.com/v2',
  },
};
const VERIFICATION_SID = `VE${'2'.repeat(32)}`;
const PHONE = '+966512345678';
const SECRET_CODE = '654321';

describe('TwilioVerifyProvider', () => {
  let http: jest.SpyInstance;
  let logs: jest.SpyInstance[];
  let provider: TwilioVerifyProvider;

  beforeEach(() => {
    http = jest.spyOn(globalThis, 'fetch');
    logs = ['log', 'warn', 'error'].map((level) =>
      jest
        .spyOn(Logger.prototype, level as 'log' | 'warn' | 'error')
        .mockImplementation(),
    );
    provider = new TwilioVerifyProvider(CONFIG);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  describe('start', () => {
    it('posts form-encoded Verifications with Basic auth, sms channel, and locale', async () => {
      http.mockResolvedValue(
        new Response(
          JSON.stringify({ sid: VERIFICATION_SID, status: 'pending' }),
          { status: 201 },
        ),
      );

      await expect(
        provider.start({ to: PHONE, locale: 'ar' }),
      ).resolves.toBeUndefined();

      expect(http).toHaveBeenCalledTimes(1);
      const [url, request] = http.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(
        `${CONFIG.twilio.verifyEndpoint}/Services/${CONFIG.twilio.verifyServiceSid}/Verifications`,
      );
      expect(request.method).toBe('POST');
      expect(request.headers).toEqual({
        Authorization: `Basic ${Buffer.from(`${CONFIG.twilio.accountSid}:${CONFIG.twilio.authToken}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      });
      expect(Object.fromEntries(request.body as URLSearchParams)).toEqual({
        To: PHONE,
        Channel: 'sms',
        Locale: 'ar',
      });
      expect(logs[0]).toHaveBeenCalledWith(
        expect.objectContaining({
          to: '+966*******78',
          verificationSid: VERIFICATION_SID,
        }),
        'Twilio Verify started',
      );
    });

    it('maps 5xx to retryable SERVICE_UNAVAILABLE SmsError', async () => {
      http.mockResolvedValue(
        new Response(JSON.stringify({ message: 'internal' }), { status: 503 }),
      );

      await expect(
        provider.start({ to: PHONE, locale: 'en' }),
      ).rejects.toMatchObject({
        code: ErrorCode.SERVICE_UNAVAILABLE,
        reason: 'unavailable',
        retryable: true,
      });
    });

    it('maps timeout to retryable SERVICE_UNAVAILABLE SmsError', async () => {
      jest.useFakeTimers();
      http.mockImplementation(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () =>
              reject(new Error('aborted')),
            );
          }),
      );

      const pending = provider.start({ to: PHONE, locale: 'ar' });
      const assertion = expect(pending).rejects.toMatchObject({
        code: ErrorCode.SERVICE_UNAVAILABLE,
        reason: 'timeout',
        retryable: true,
      });
      await jest.advanceTimersByTimeAsync(CONFIG.providerTimeoutMs + 10);
      await assertion;
    });

    it('never logs the full phone number or auth token on error', async () => {
      http.mockResolvedValue(
        new Response(JSON.stringify({ code: 20003, message: 'auth failed' }), {
          status: 401,
        }),
      );

      await expect(
        provider.start({ to: PHONE, locale: 'ar' }),
      ).rejects.toBeInstanceOf(SmsError);

      const logged = JSON.stringify(
        logs.map((spy) => spy.mock.calls as unknown[]),
      );
      expect(logged).not.toContain(PHONE);
      expect(logged).not.toContain(CONFIG.twilio.authToken);
    });
  });

  describe('check', () => {
    it('returns approved when Twilio responds with status approved', async () => {
      http.mockResolvedValue(
        new Response(JSON.stringify({ status: 'approved', valid: true }), {
          status: 200,
        }),
      );

      await expect(
        provider.check({ to: PHONE, code: SECRET_CODE }),
      ).resolves.toBe('approved');
    });

    it.each(['pending', 'denied', 'canceled'])(
      'returns denied when Twilio responds with status %s',
      async (status) => {
        http.mockResolvedValue(
          new Response(JSON.stringify({ status, valid: false }), {
            status: 200,
          }),
        );

        await expect(
          provider.check({ to: PHONE, code: SECRET_CODE }),
        ).resolves.toBe('denied');
      },
    );

    it.each([
      [404, 20404],
      [429, 60202],
      [429, 60203],
    ])(
      'returns expired when Twilio responds with HTTP %d and code %d',
      async (status, code) => {
        http.mockResolvedValue(
          new Response(JSON.stringify({ code }), { status }),
        );

        await expect(
          provider.check({ to: PHONE, code: SECRET_CODE }),
        ).resolves.toBe('expired');
      },
    );

    it('maps 5xx to retryable SERVICE_UNAVAILABLE SmsError and never logs the code', async () => {
      http.mockResolvedValue(
        new Response(JSON.stringify({ message: 'upstream' }), { status: 500 }),
      );

      await expect(
        provider.check({ to: PHONE, code: SECRET_CODE }),
      ).rejects.toMatchObject({
        code: ErrorCode.SERVICE_UNAVAILABLE,
        reason: 'unavailable',
        retryable: true,
      });

      const logged = JSON.stringify(
        logs.map((spy) => spy.mock.calls as unknown[]),
      );
      expect(logged).not.toContain(SECRET_CODE);
      expect(logged).not.toContain(PHONE);
    });
  });
});
