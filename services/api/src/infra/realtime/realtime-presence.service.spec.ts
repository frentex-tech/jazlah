import { RealtimePresenceService } from './realtime-presence.service';

/** Redis sorted sets in memory: the commands presence uses, and a switch to fail them. */
function sortedSets() {
  const sets = new Map<string, Map<string, number>>();
  const expiries = new Map<string, number>();
  let down = false;
  const fail = () => Promise.reject(new Error('redis is down'));
  const setOf = (key: string) => {
    const set = sets.get(key) ?? new Map<string, number>();
    sets.set(key, set);
    return set;
  };
  const max = (bound: number | string) =>
    bound === '+inf' ? Infinity : Number(bound);
  return {
    sets,
    expiries,
    stop(): void {
      down = true;
    },
    client: {
      multi() {
        const ops: (() => void)[] = [];
        const chain = {
          zremrangebyscore(key: string, _min: string, upTo: number) {
            ops.push(() => {
              for (const [member, score] of setOf(key)) {
                if (score <= upTo) setOf(key).delete(member);
              }
            });
            return chain;
          },
          zadd(key: string, score: number, member: string) {
            ops.push(() => setOf(key).set(member, score));
            return chain;
          },
          expire(key: string, seconds: number) {
            ops.push(() => expiries.set(key, seconds));
            return chain;
          },
          exec() {
            if (down) return fail();
            ops.forEach((op) => op());
            return Promise.resolve([]);
          },
        };
        return chain;
      },
      zrem(key: string, member: string) {
        if (down) return fail();
        return Promise.resolve(setOf(key).delete(member) ? 1 : 0);
      },
      zcount(key: string, min: number, upTo: string) {
        if (down) return fail();
        return Promise.resolve(
          [...setOf(key).values()].filter((s) => s >= min && s <= max(upTo))
            .length,
        );
      },
    },
  };
}

const KEY = 'jazla-test:presence:user:1';

function start(redis: ReturnType<typeof sortedSets>) {
  const presence = new RealtimePresenceService(redis.client as never, {
    keyPrefix: 'jazla-test',
  });
  presence.onModuleInit();
  return presence;
}

/** Lets the fire-and-forget writes settle. */
const settle = () => jest.advanceTimersByTimeAsync(0);

describe('realtime presence', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-27T09:00:00.000Z') });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('counts a connected socket for 90 s, with a 120 s key expiry, until it disconnects', async () => {
    const redis = sortedSets();
    const presence = start(redis);
    expect(await presence.isConnected('user:1')).toBe(false);

    presence.connected('s1', 'user:1');
    await settle();
    expect(redis.sets.get(KEY)?.get('s1')).toBe(Date.now() + 90_000);
    expect(redis.expiries.get(KEY)).toBe(120);
    expect(await presence.isConnected('user:1')).toBe(true);
    expect(await presence.isConnected('user:2')).toBe(false);

    presence.disconnected('s1');
    await settle();
    expect(await presence.isConnected('user:1')).toBe(false);
    await presence.onModuleDestroy();
  });

  it('refreshes its live sockets every 30 s, so they keep counting past 90 s', async () => {
    const redis = sortedSets();
    const presence = start(redis);
    presence.connected('s1', 'user:1');
    await jest.advanceTimersByTimeAsync(200_000);
    expect(await presence.isConnected('user:1')).toBe(true);
    expect(redis.sets.get(KEY)?.get('s1')).toBeGreaterThan(Date.now() + 60_000);
    await presence.onModuleDestroy();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("stops counting a dead replica's socket at its expiry", async () => {
    const redis = sortedSets();
    // The socket another process wrote, then never refreshed.
    redis.sets.set(KEY, new Map([['gone', Date.now() + 90_000]]));
    const presence = start(redis);
    expect(await presence.isConnected('user:1')).toBe(true);
    jest.setSystemTime(Date.now() + 90_001);
    expect(await presence.isConnected('user:1')).toBe(false);
    await presence.onModuleDestroy();
  });

  it('keeps a room connected while another of its sockets is live', async () => {
    const redis = sortedSets();
    const presence = start(redis);
    presence.connected('s1', 'user:1');
    presence.connected('s2', 'user:1');
    await settle();
    presence.disconnected('s1');
    await settle();
    expect(await presence.isConnected('user:1')).toBe(true);
    await presence.onModuleDestroy();
  });

  it('drops at the next refresh a socket the namespace no longer holds, which never sent disconnect', async () => {
    const redis = sortedSets();
    const presence = start(redis);
    const live = new Map<string, unknown>([['s1', {}]]);
    presence.watch(live);
    presence.connected('s1', 'user:1');
    presence.connected('s2', 'user:2');
    await settle();
    expect(await presence.isConnected('user:2')).toBe(true);
    await jest.advanceTimersByTimeAsync(30_000);
    expect(await presence.isConnected('user:1')).toBe(true);
    expect(await presence.isConnected('user:2')).toBe(false);
    expect(redis.sets.get('jazla-test:presence:user:2')?.has('s2')).toBe(false);
    await presence.onModuleDestroy();
  });

  it("removes this replica's own sockets at shutdown, and only those", async () => {
    const redis = sortedSets();
    redis.sets.set(KEY, new Map([['elsewhere', Date.now() + 90_000]]));
    const presence = start(redis);
    presence.connected('s1', 'user:1');
    presence.connected('s2', 'user:2');
    await settle();
    await presence.onModuleDestroy();
    expect([...(redis.sets.get(KEY)?.keys() ?? [])]).toEqual(['elsewhere']);
    expect(await presence.isConnected('user:2')).toBe(false);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('fails open: says not connected when Redis errors, and never throws on writes', async () => {
    const redis = sortedSets();
    const presence = start(redis);
    presence.connected('s1', 'user:1');
    await settle();
    redis.stop();
    expect(() => presence.connected('s2', 'user:1')).not.toThrow();
    expect(() => presence.disconnected('s1')).not.toThrow();
    await settle();
    expect(await presence.isConnected('user:1')).toBe(false);
    await presence.onModuleDestroy();
  });
});
