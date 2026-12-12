import { EventEmitter } from 'node:events';
import { RealtimeService } from './realtime.service';

/** The namespace double: records emits, can be told to fail. */
function namespace(
  emitImpl?: (room: string, event: string, payload: object) => void,
) {
  const emitted: [string, string, object][] = [];
  return {
    emitted,
    to(room: string) {
      return {
        emit(event: string, payload: object): void {
          emitted.push([room, event, payload]);
          emitImpl?.(room, event, payload);
        },
      };
    },
  };
}

/**
 * Redis publish/subscribe in memory: every subscriber made by `duplicate` on any client
 * of one bus receives what any client publishes, as processes sharing a Redis do.
 */
function bus() {
  const subscribers: EventEmitter[] = [];
  let down = false;
  return {
    stop(): void {
      down = true;
    },
    client() {
      return {
        publish(channel: string, message: string): Promise<number> {
          if (down) {
            return Promise.reject(new Error('redis is down'));
          }
          for (const subscriber of subscribers) {
            subscriber.emit('message', channel, message);
          }
          return Promise.resolve(subscribers.length);
        },
        duplicate() {
          const subscriber = new EventEmitter();
          return Object.assign(subscriber, {
            subscribe(): Promise<number> {
              subscribers.push(subscriber);
              return Promise.resolve(1);
            },
            disconnect(): void {
              subscribers.splice(subscribers.indexOf(subscriber), 1);
            },
          });
        },
      };
    },
  };
}

function start(
  redis: ReturnType<typeof bus>,
  ns?: ReturnType<typeof namespace>,
) {
  const service = new RealtimeService(redis.client() as never, {
    keyPrefix: 'jazla-test',
  });
  service.onModuleInit();
  if (ns !== undefined) {
    service.attach(ns as never);
  }
  return service;
}

describe('the realtime service', () => {
  it('drops a notification until the socket server exists, and never throws', () => {
    const service = start(bus());
    expect(() =>
      service.emitTo('user:1', 'order.updated', { orderId: 'o1' }),
    ).not.toThrow();
  });

  it('broadcasts to the one room it is given, once', () => {
    const ns = namespace();
    const service = start(bus(), ns);
    service.emitTo('vendor:1', 'order.created', { orderId: 'o1' });
    expect(ns.emitted).toEqual([
      ['vendor:1', 'order.created', { orderId: 'o1' }],
    ]);
  });

  it('reaches the sockets of every process that shares the Redis, once each', () => {
    const redis = bus();
    const here = namespace();
    const there = namespace();
    const writer = start(redis, here);
    start(redis, there);
    writer.emitTo('user:1', 'order.updated', { orderId: 'o1' });
    const expected = [['user:1', 'order.updated', { orderId: 'o1' }]];
    expect(here.emitted).toEqual(expected);
    expect(there.emitted).toEqual(expected);
  });

  it('stops delivering after shutdown', () => {
    const redis = bus();
    const stopped = namespace();
    start(redis, stopped).onApplicationShutdown();
    start(redis, namespace()).emitTo('user:1', 'order.updated', {});
    expect(stopped.emitted).toEqual([]);
  });

  it('delivers to its own sockets when Redis does not take the publication', async () => {
    const redis = bus();
    const ns = namespace();
    const service = start(redis, ns);
    redis.stop();
    service.emitTo('user:1', 'order.updated', { orderId: 'o1' });
    await Promise.resolve();
    expect(ns.emitted).toEqual([
      ['user:1', 'order.updated', { orderId: 'o1' }],
    ]);
  });

  it('ignores a publication that is not a notification', () => {
    const redis = bus();
    const ns = namespace();
    start(redis, ns);
    void redis.client().publish('jazla-test:realtime', 'not json');
    void redis.client().publish('jazla-test:realtime', '{"room":1}');
    expect(ns.emitted).toEqual([]);
  });

  it('keeps a broadcast failure to itself: a lost hint, never a failed operation', () => {
    const service = start(
      bus(),
      namespace(() => {
        throw new Error('socket gone');
      }),
    );
    expect(() =>
      service.emitTo('admin:orders', 'order.updated', { orderId: 'o1' }),
    ).not.toThrow();
  });
});
