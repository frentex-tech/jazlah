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

describe('the realtime service', () => {
  it('drops a notification until the socket server exists, and never throws', () => {
    const service = new RealtimeService();
    expect(() =>
      service.emitTo('user:1', 'order.updated', { orderId: 'o1' }),
    ).not.toThrow();
  });

  it('broadcasts to the one room it is given', () => {
    const service = new RealtimeService();
    const ns = namespace();
    service.attach(ns as never);
    service.emitTo('vendor:1', 'order.created', { orderId: 'o1' });
    expect(ns.emitted).toEqual([
      ['vendor:1', 'order.created', { orderId: 'o1' }],
    ]);
  });

  it('keeps a broadcast failure to itself: a lost hint, never a failed operation', () => {
    const service = new RealtimeService();
    service.attach(
      namespace(() => {
        throw new Error('socket gone');
      }) as never,
    );
    expect(() =>
      service.emitTo('admin:orders', 'order.updated', { orderId: 'o1' }),
    ).not.toThrow();
  });
});
