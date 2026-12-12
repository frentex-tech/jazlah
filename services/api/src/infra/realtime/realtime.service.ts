import {
  Inject,
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import type { Redis } from 'ioredis';
import type { Namespace } from 'socket.io';
import { z } from 'zod';
import { redisConfig } from '@config/redis.config';
import type { RedisConfig } from '@config/redis-config.type';
import { RedisService } from '@infra/redis/redis.service';
import { REALTIME_NAMESPACE } from './realtime.constants';
import type { Realtime } from './realtime.port';

/** What travels on the Redis channel: one `emitTo` call. */
const notificationSchema = z.object({
  room: z.string(),
  event: z.string(),
  payload: z.record(z.string(), z.unknown()),
});
type Notification = z.infer<typeof notificationSchema>;

/**
 * The only implementation of the realtime port: one socket.io namespace (`/rt`),
 * attached by the gateway once the adapter has created it.
 *
 * Every process of the API holds its own sockets, so a notification travels through
 * Redis (publish/subscribe on `<REDIS_KEY_PREFIX>:realtime`): the process where the
 * order changed publishes it, and every process, that one included, delivers it to the
 * sockets it holds. That is what lets several API replicas, and the worker process,
 * notify a client connected to any of them (`DECISIONS.md`, "Realtime").
 *
 * Still a losable hint: when Redis does not take the publication, this process
 * delivers to its own sockets and logs it; a notification that arrives before the
 * socket server is ready is dropped with a warning.
 */
@Injectable()
export class RealtimeService
  implements Realtime, OnModuleInit, OnApplicationShutdown
{
  private readonly logger = new Logger(RealtimeService.name);
  private readonly channel: string;
  private namespace: Namespace | null = null;
  private subscriber: Redis | null = null;

  constructor(
    @Inject(RedisService)
    private readonly redis: Pick<Redis, 'publish' | 'duplicate'>,
    @Inject(redisConfig.KEY) config: Pick<RedisConfig, 'keyPrefix'>,
  ) {
    this.channel = `${config.keyPrefix}:realtime`;
  }

  /** Called by the gateway in `afterInit`; the idempotent setter of a test double. */
  attach(namespace: Namespace): void {
    this.namespace = namespace;
  }

  /**
   * Starts listening, on a connection of its own (a subscribed connection accepts no
   * other command). It never fails the start: the subscription waits for Redis and
   * ioredis restores it after every reconnect.
   */
  onModuleInit(): void {
    const subscriber = this.redis.duplicate({ maxRetriesPerRequest: null });
    this.subscriber = subscriber;
    // Without a listener ioredis prints every connection error; RedisService reports outages.
    subscriber.on('error', () => undefined);
    subscriber.on('message', (_channel, message) => {
      this.deliver(message);
    });
    subscriber.subscribe(this.channel).catch((error: unknown) => {
      this.logger.error(
        { err: error },
        'Realtime notifications of other processes are not received: the subscription failed',
      );
    });
  }

  onApplicationShutdown(): void {
    this.subscriber?.disconnect();
  }

  emitTo(room: string, event: string, payload: object): void {
    const notification = { room, event, payload };
    // Never throws into the caller: a broadcast failure is a lost hint, nothing more.
    try {
      this.redis
        .publish(this.channel, JSON.stringify(notification))
        .catch((error: unknown) => {
          this.publishedLocallyOnly(error, notification);
        });
    } catch (error) {
      this.publishedLocallyOnly(error, notification);
    }
  }

  private publishedLocallyOnly(
    error: unknown,
    notification: { room: string; event: string; payload: object },
  ): void {
    this.logger.warn(
      { err: error, room: notification.room, event: notification.event },
      'A realtime notification did not reach Redis: only the sockets of this process receive it',
    );
    this.broadcast(notification);
  }

  /** A publication from any process, this one included. */
  private deliver(message: string): void {
    let parsed: unknown;
    try {
      parsed = JSON.parse(message);
    } catch {
      parsed = undefined;
    }
    const notification = notificationSchema.safeParse(parsed);
    if (!notification.success) {
      this.logger.error(
        'A realtime publication of an unknown shape was ignored',
      );
      return;
    }
    this.broadcast(notification.data);
  }

  private broadcast({
    room,
    event,
    payload,
  }: {
    room: string;
    event: string;
    payload: object;
  }): void {
    if (this.namespace === null) {
      this.logger.warn(
        { room, event },
        `A ${REALTIME_NAMESPACE} notification was dropped: the socket server was not ready yet`,
      );
      return;
    }
    try {
      this.namespace.to(room).emit(event, payload);
    } catch (error) {
      this.logger.error(
        { err: error, room, event },
        'A realtime broadcast failed; recipients recover by refetching',
      );
    }
  }
}
