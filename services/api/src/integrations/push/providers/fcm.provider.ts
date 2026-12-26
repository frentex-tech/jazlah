import { randomUUID } from 'node:crypto';
import { cert, deleteApp, initializeApp } from 'firebase-admin/app';
import {
  getMessaging,
  type BatchResponse,
  type MulticastMessage,
  type SendResponse,
} from 'firebase-admin/messaging';
import { withTimeout } from '@common/async/with-timeout';
import type { NotificationProvider } from '../push.port';
import type { PushMessage, PushResult } from '../push.types';
import { PushConfigurationError } from '../push.errors';

const MAX_TOKENS = 500;
const MULTICAST_TIMEOUT_MS = 8_000;
const INVALID_TOKEN = new Set([
  'messaging/invalid-registration-token',
  'messaging/registration-token-not-registered',
]);
const MISCONFIGURED = new Set([
  'app/invalid-credential',
  'messaging/authentication-error',
  'messaging/mismatched-credential',
  'messaging/third-party-auth-error',
]);
const QUOTA = new Set([
  'messaging/message-rate-exceeded',
  'messaging/device-message-rate-exceeded',
  'messaging/topics-message-rate-exceeded',
]);
const TRANSIENT_NETWORK = new Set([
  'EAI_AGAIN',
  'ECONNREFUSED',
  'ECONNRESET',
  'ENETUNREACH',
  'ETIMEDOUT',
]);
const INVALID_REQUEST = new Set([
  'messaging/invalid-argument',
  'messaging/invalid-recipient',
  'messaging/invalid-payload',
  'messaging/invalid-data-payload-key',
  'messaging/invalid-options',
  'messaging/invalid-package-name',
  'messaging/payload-size-limit-exceeded',
]);

type MessagingFailure = {
  code?: string;
  cause?: { code?: string; response?: { status: number; headers?: Headers } };
  httpResponse?: {
    status: number;
    headers: Record<string, unknown>;
    data?: unknown;
  };
};

export class FcmPushProvider implements NotificationProvider {
  readonly name = 'fcm';

  constructor(
    private readonly messaging: {
      sendEachForMulticast(
        message: MulticastMessage & { tokens: string[] },
      ): Promise<BatchResponse>;
    },
    private readonly close?: () => Promise<void>,
  ) {}

  static fromServiceAccount(account: {
    projectId: string;
    clientEmail: string;
    privateKey: string;
  }): FcmPushProvider {
    try {
      const app = initializeApp(
        { credential: cert(account) },
        `jazlah-push-${randomUUID()}`,
      );
      return new FcmPushProvider(getMessaging(app), () => deleteApp(app));
    } catch {
      throw new PushConfigurationError(
        'Unable to initialize FCM with FIREBASE_SERVICE_ACCOUNT_JSON',
      );
    }
  }

  timeoutMsFor(message: PushMessage): number {
    return (
      Math.ceil(message.destinations.length / MAX_TOKENS) *
        MULTICAST_TIMEOUT_MS +
      2_000
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.close?.();
  }

  async send(
    message: PushMessage,
    signal: AbortSignal,
  ): Promise<readonly PushResult[]> {
    const payload: Omit<MulticastMessage, 'tokens'> = {
      notification: { title: message.title, body: message.body },
      ...(message.data && {
        data: {
          route: message.data.route,
          id: message.data.id,
          ...(message.data.link && {
            linkKind: message.data.link.kind,
            linkId: message.data.link.id,
          }),
          ...(message.data.conversationId !== undefined && {
            conversationId: message.data.conversationId,
          }),
        },
      }),
      // A thread key stacks one thread's pushes: Android replaces by tag, iOS groups by thread-id.
      android: {
        priority: 'high',
        notification: {
          channelId: 'transactional',
          ...(message.threadKey !== undefined && { tag: message.threadKey }),
        },
      },
      apns: {
        headers: { 'apns-priority': '10', 'apns-push-type': 'alert' },
        payload: {
          aps: {
            sound: 'default',
            ...(message.threadKey !== undefined && {
              'thread-id': message.threadKey,
            }),
          },
        },
      },
    };

    const results: PushResult[] = [];
    for (let i = 0; i < message.destinations.length; i += MAX_TOKENS) {
      const tokens = message.destinations.slice(i, i + MAX_TOKENS);
      const batch = await this.sendBatch(payload, tokens, signal);
      results.push(...batch);
    }
    return results;
  }

  private async sendBatch(
    payload: Omit<MulticastMessage, 'tokens'>,
    tokens: string[],
    signal: AbortSignal,
  ): Promise<PushResult[]> {
    let responses: SendResponse[];
    try {
      signal.throwIfAborted();
      ({ responses } = await withTimeout(
        this.messaging.sendEachForMulticast({ ...payload, tokens }),
        MULTICAST_TIMEOUT_MS,
      ));
    } catch (error) {
      return tokens.map((token) => mapFailure(token, error, false));
    }
    return tokens.map((destination, index) => {
      const response = responses[index];
      return response?.success && response.messageId
        ? { destination, accepted: true, messageId: response.messageId }
        : mapFailure(destination, response?.error, true);
    });
  }
}

function mapFailure(
  destination: string,
  error: unknown,
  perToken: boolean,
): PushResult {
  const failure =
    typeof error === 'object' && error !== null
      ? (error as MessagingFailure)
      : undefined;
  const code = failure?.code ?? '';
  const response = failure?.httpResponse;
  const status = response?.status;
  if (
    code === 'messaging/registration-token-not-registered' &&
    status === 404 &&
    !isUnregistered(response?.data)
  ) {
    return {
      destination,
      accepted: false,
      reason: 'misconfigured',
      retryable: false,
    };
  }
  if (perToken && INVALID_TOKEN.has(code)) {
    return {
      destination,
      accepted: false,
      reason: 'invalid-destination',
      retryable: false,
    };
  }
  // The SDK wraps OAuth network and server failures as invalid-credential too.
  const oauth = code === 'app/invalid-credential' ? failure?.cause : undefined;
  const oauthStatus = oauth?.response?.status ?? 0;
  if (
    oauthStatus === 429 ||
    oauthStatus >= 500 ||
    TRANSIENT_NETWORK.has(oauth?.code ?? '')
  ) {
    const retryAfterAt = retryDeadline(
      oauth?.response?.headers?.get('retry-after'),
    );
    return {
      destination,
      accepted: false,
      reason: oauthStatus === 429 ? 'throttled' : 'unavailable',
      retryable: true,
      ...(retryAfterAt !== undefined && { retryAfterAt }),
    };
  }
  if (MISCONFIGURED.has(code) || status === 401 || status === 403) {
    return {
      destination,
      accepted: false,
      reason: 'misconfigured',
      retryable: false,
    };
  }
  const throttled = QUOTA.has(code) || status === 429;
  const retryable =
    throttled || (!INVALID_REQUEST.has(code) && !INVALID_TOKEN.has(code));
  const retryAfterAt = retryable
    ? retryDeadline(response?.headers?.['retry-after'])
    : undefined;
  return {
    destination,
    accepted: false,
    reason: throttled ? 'throttled' : 'unavailable',
    retryable,
    ...(retryAfterAt !== undefined && { retryAfterAt }),
  };
}

// The SDK maps a generic project/endpoint NOT_FOUND to the same code as UNREGISTERED.
function isUnregistered(data: unknown): boolean {
  if (!isRecord(data)) return false;
  const { error } = data;
  if (error === 'NotRegistered' || error === 'UNREGISTERED') return true;
  return (
    isRecord(error) &&
    Array.isArray(error.details) &&
    error.details.some(
      (detail: unknown) =>
        isRecord(detail) &&
        detail['@type'] ===
          'type.googleapis.com/google.firebase.fcm.v1.FcmError' &&
        detail.errorCode === 'UNREGISTERED',
    )
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function retryDeadline(header: unknown): number | undefined {
  if (typeof header !== 'string') return undefined;
  const value = header.trim();
  const deadline = /^\d+$/.test(value)
    ? Date.now() + Number(value) * 1_000
    : Date.parse(value);
  return Number.isFinite(deadline) && deadline > 0 && deadline <= 8.64e15
    ? deadline
    : undefined;
}
