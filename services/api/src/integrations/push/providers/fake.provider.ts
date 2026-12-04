import type { NotificationProvider } from '../push.port';
import type { PushMessage, PushResult } from '../push.types';
/** Deterministic test-only provider. */
export class FakePushProvider implements NotificationProvider {
  readonly name = 'fake';
  readonly calls: PushMessage[] = [];
  readonly failures = new Map<
    string,
    Extract<PushResult, { accepted: false }>
  >();
  send(message: PushMessage): Promise<readonly PushResult[]> {
    this.calls.push(message);
    return Promise.resolve(
      message.destinations.map(
        (destination) =>
          this.failures.get(destination) ?? {
            destination,
            accepted: true,
            messageId: `fake-${this.calls.length}`,
          },
      ),
    );
  }
}
