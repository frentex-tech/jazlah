import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import type { Redis } from 'ioredis';
import { redisConfig } from '@config/redis.config';
import type { RedisConfig } from '@config/redis-config.type';
import { RedisService } from '@infra/redis/redis.service';
import { REALTIME_PRESENCE_TIMINGS } from './realtime-presence.constants';
import type { RealtimePresence } from './realtime-presence.port';

/**
 * The presence port's one implementation (chat.md §10). Each room has a Redis sorted
 * set `<REDIS_KEY_PREFIX>:presence:<room>`: member = socket id, score = the ms until
 * which that socket counts as live. The gateway calls `connected` once a socket joined
 * its room and `disconnected` when it leaves; this process rewrites the expiry of its
 * own live sockets every 30 s (one unref'd timer, cleared at shutdown), so a crashed
 * replica's sockets stop counting within 90 s. Every write also drops expired members
 * and sets the key to expire in 120 s.
 *
 * Writes are losable hints: a failure is logged, never thrown into the gateway. A
 * process with no gateway (the worker) only reads, through `isConnected`.
 */
@Injectable()
export class RealtimePresenceService
  implements RealtimePresence, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(RealtimePresenceService.name);
  private readonly prefix: string;
  /** This process's live sockets: socket id → room. */
  private readonly sockets = new Map<string, string>();
  private refresher: NodeJS.Timeout | null = null;

  constructor(
    @Inject(RedisService)
    private readonly redis: Pick<Redis, 'multi' | 'zrem' | 'zcount'>,
    @Inject(redisConfig.KEY) config: Pick<RedisConfig, 'keyPrefix'>,
  ) {
    this.prefix = `${config.keyPrefix}:presence:`;
  }

  onModuleInit(): void {
    this.refresher = setInterval(() => {
      for (const [socketId, room] of this.sockets) {
        this.write(socketId, room);
      }
    }, REALTIME_PRESENCE_TIMINGS.refreshMs);
    this.refresher.unref();
  }

  onModuleDestroy(): void {
    if (this.refresher !== null) {
      clearInterval(this.refresher);
      this.refresher = null;
    }
  }

  /** A socket of this process joined `room`. */
  connected(socketId: string, room: string): void {
    this.sockets.set(socketId, room);
    this.write(socketId, room);
  }

  /** A socket of this process left. */
  disconnected(socketId: string): void {
    const room = this.sockets.get(socketId);
    if (room === undefined) {
      return;
    }
    this.sockets.delete(socketId);
    this.redis.zrem(this.keyOf(room), socketId).catch((error: unknown) => {
      this.logger.warn(
        { err: error, room },
        'A socket left but presence was not updated; it stops counting at its expiry',
      );
    });
  }

  async isConnected(room: string): Promise<boolean> {
    try {
      return (
        (await this.redis.zcount(this.keyOf(room), Date.now(), '+inf')) > 0
      );
    } catch (error) {
      // Fails open (port doc): a duplicate push beats a lost one.
      this.logger.warn(
        { err: error, room },
        'Presence could not be read: the room counts as not connected',
      );
      return false;
    }
  }

  private write(socketId: string, room: string): void {
    const key = this.keyOf(room);
    const now = Date.now();
    this.redis
      .multi()
      .zremrangebyscore(key, '-inf', now)
      .zadd(key, now + REALTIME_PRESENCE_TIMINGS.socketTtlMs, socketId)
      .expire(key, REALTIME_PRESENCE_TIMINGS.keyTtlSeconds)
      .exec()
      .catch((error: unknown) => {
        this.logger.warn(
          { err: error, room },
          'Presence was not written: the socket may count as not connected',
        );
      });
  }

  private keyOf(room: string): string {
    return `${this.prefix}${room}`;
  }
}
