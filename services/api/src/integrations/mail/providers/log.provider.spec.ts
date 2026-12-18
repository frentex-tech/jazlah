import { Logger } from '@nestjs/common';
import { LogMailProvider } from './log.provider';

describe('LogMailProvider', () => {
  afterEach(() => jest.restoreAllMocks());

  it('sends nothing, never fails, and logs no recipient, subject or body', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const message = {
      to: 'customer@example.com',
      subject: 'Your code',
      text: 'code 4821',
    };

    const sent = await new LogMailProvider().send(message);

    expect(sent.provider).toBe('log');
    expect(sent.messageId).toMatch(/^log-/u);
    const logged = JSON.stringify(warn.mock.calls);
    expect(logged).toContain('RESEND_API_KEY is not set');
    for (const value of Object.values(message)) {
      expect(logged).not.toContain(value);
    }
  });
});
