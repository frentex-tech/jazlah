import type { PushMessage, PushResult } from './push.types';
export const NOTIFICATION_PROVIDER = Symbol('NOTIFICATION_PROVIDER');
/** One bounded attempt, with independent results for every destination. */
export interface NotificationProvider {
  readonly name: string;
  /** Overall guard for providers that make multiple individually bounded calls. */
  timeoutMsFor?(message: PushMessage): number;
  send(
    message: PushMessage,
    signal: AbortSignal,
  ): Promise<readonly PushResult[]>;
}
