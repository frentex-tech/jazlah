import type { MailPort } from '../mail.port';
import type { MailMessage, MailSent } from '../mail.types';

/** What the next call does instead of sending: reject with an error, or never answer. */
type Planned = Readonly<{ fail: unknown }> | 'hang';

/**
 * The mail port in memory, for tests: no network, deterministic message ids
 * (`<name>-1`, `<name>-2`, …), every email it accepted kept in `sent`, every call in
 * `calls`. Give each instance its own name to build an ordered list.
 *
 * To test fallback, plan what the next calls do, in order: `failNext(error)` rejects
 * with `error` (a MailError, retryable or not, or anything else, which the service
 * treats as undocumented); `hangNext()` never answers until the service aborts the
 * call (`aborted` counts those aborts), for timeouts.
 *
 * Exported from the integration's `testing.ts` (R22); production code never sees it.
 */
export class FakeMailProvider implements MailPort {
  /** Every message accepted, in order. */
  readonly sent: MailMessage[] = [];
  /** Every message the service tried to send through this provider, in order. */
  readonly calls: MailMessage[] = [];
  /** How many calls the service aborted (its timeout) before they settled. */
  aborted = 0;
  private readonly planned: Planned[] = [];

  constructor(readonly name = 'fake') {}

  /** The next unplanned call rejects with `error`. Calls queue up in order. */
  failNext(error: unknown): this {
    this.planned.push({ fail: error });
    return this;
  }

  /** The next unplanned call never settles; it rejects only once its signal aborts. */
  hangNext(): this {
    this.planned.push('hang');
    return this;
  }

  async send(message: MailMessage, signal: AbortSignal): Promise<MailSent> {
    this.calls.push(message);
    const plan = this.planned.shift();
    if (plan === 'hang') {
      return new Promise<never>((_, reject) => {
        signal.addEventListener('abort', () => {
          this.aborted += 1;
          reject(new Error('aborted'));
        });
      });
    }
    // Asynchronous like a real provider, so callers cannot depend on synchronous effects.
    await Promise.resolve();
    if (plan !== undefined) {
      throw plan.fail;
    }
    this.sent.push(message);
    return {
      provider: this.name,
      messageId: `${this.name}-${this.sent.length}`,
    };
  }
}
