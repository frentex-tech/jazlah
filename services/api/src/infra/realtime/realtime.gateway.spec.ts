import type { Namespace, Socket } from 'socket.io';
import type { AccessTokenVerification } from '@common/auth/access-token-verification.type';
import type { AccessTokenVerifier } from '@common/auth/access-token-verifier.interface';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import type { HttpConfig } from '@config/http-config.type';
import { roomOf } from './realtime-rooms';
import { RealtimePresenceService } from './realtime-presence.service';
import { RealtimeGateway } from './realtime.gateway';
import { RealtimeService } from './realtime.service';

const CUSTOMER: AuthenticatedUser = {
  userId: 'user-1',
  sessionId: 'session-1',
  audience: 'customer',
  organisationId: null,
};

const ADMIN: AuthenticatedUser = {
  userId: 'user-2',
  sessionId: 'session-2',
  audience: 'admin',
  organisationId: null,
};

const VENDOR: AuthenticatedUser = {
  userId: 'user-3',
  sessionId: 'session-3',
  audience: 'vendor',
  organisationId: 'vendor-1',
};

const KITCHEN: AuthenticatedUser = {
  userId: 'user-4',
  sessionId: 'session-4',
  audience: 'kitchen',
  organisationId: 'vendor-1',
};

const HTTP: Pick<HttpConfig, 'corsOrigins'> = { corsOrigins: [] };

/** A socket.io client double: the handshake the gateway may read, and a join spy. */
function client(options: {
  authorization?: string;
  auth?: unknown;
  origin?: string;
}): {
  socket: Socket;
  joined: jest.SpyInstance;
  disconnected: jest.Mock;
  leave: () => void;
} {
  const joined = jest.fn(() => Promise.resolve());
  const disconnected = jest.fn();
  let onDisconnect: (() => void) | undefined;
  const socket = {
    id: 'socket-1',
    handshake: {
      headers: {
        ...(options.authorization === undefined
          ? {}
          : { authorization: options.authorization }),
        ...(options.origin === undefined ? {} : { origin: options.origin }),
      },
      auth: options.auth,
    },
    join: joined,
    disconnect: disconnected,
    once: (_event: string, callback: () => void) => {
      onDisconnect = callback;
    },
  } as unknown as Socket;
  return { socket, joined, disconnected, leave: () => onDisconnect?.() };
}

/** A verifier double: every token is the given verification. */
function verifierOf(
  verification: AccessTokenVerification,
): AccessTokenVerifier {
  return { verify: () => Promise.resolve(verification) };
}

/** A presence double recording the gateway's connects and disconnects. */
function presenceDouble() {
  const connected = jest.fn();
  const disconnected = jest.fn();
  const watch = jest.fn();
  return {
    connected,
    disconnected,
    watch,
    service: {
      connected,
      disconnected,
      watch,
    } as unknown as RealtimePresenceService,
  };
}

type Middleware = (socket: Socket, next: (err?: Error) => void) => void;

/** The `connection` listener afterInit registered on the namespace, by middleware. */
const connections = new WeakMap<Middleware, (socket: Socket) => void>();

/** Runs the handshake; on acceptance, emits `connection` as socket.io does after `next()`. */
async function admit(
  middleware: Middleware,
  socket: Socket,
): Promise<Error | undefined> {
  const verdict = await new Promise<Error | undefined>((resolve) =>
    middleware(socket, resolve),
  );
  if (verdict === undefined) connections.get(middleware)?.(socket);
  return verdict;
}

/** The gateway with its namespace middleware registered, exactly as afterInit leaves it. */
function gatewayOf(
  corsOrigins: string[],
  verification: AccessTokenVerification,
  verifier: AccessTokenVerifier = verifierOf(verification),
  suspended = false,
  presence: RealtimePresenceService = presenceDouble().service,
): Middleware {
  const registered: Middleware[] = [];
  let onConnection: ((socket: Socket) => void) | undefined;
  const namespace = {
    sockets: new Map(),
    use: (middleware: Middleware) => {
      registered.push(middleware);
    },
    on: (event: string, listener: (socket: Socket) => void) => {
      if (event === 'connection') onConnection = listener;
    },
  };
  const gateway = new RealtimeGateway(
    verifier,
    { ...HTTP, corsOrigins },
    // Never started here: the gateway only attaches its namespace to it.
    new RealtimeService({} as never, { keyPrefix: 'jazla-test' }),
    presence,
    { isSuspended: () => Promise.resolve(suspended) },
  );
  gateway.afterInit(namespace as unknown as Namespace);
  if (onConnection !== undefined) connections.set(registered[0], onConnection);
  return registered[0];
}

/**
 * Runs the registered handshake for one client and resolves once the middleware has
 * given its verdict: the refusal (CONNECT_ERROR at the client) or acceptance.
 */
async function connect(
  options: {
    authorization?: string;
    auth?: unknown;
    origin?: string;
    corsOrigins?: string[];
    verification?: AccessTokenVerification;
  } = {},
): Promise<{ verdict: Error | undefined; joined: jest.SpyInstance }> {
  const { socket, joined } = client(options);
  const middleware = gatewayOf(
    options.corsOrigins ?? [],
    options.verification ?? { status: 'invalid' },
  );
  let verdict: Error | undefined = undefined;
  await new Promise<void>((resolve) => {
    middleware(socket, (error) => {
      verdict = error;
      resolve();
    });
  });
  return { verdict, joined };
}

describe('the realtime gateway handshake', () => {
  it('refuses rejected verification and room joins instead of leaving a pending handshake', async () => {
    for (const failure of ['verify', 'join']) {
      const { socket, joined } = client({ authorization: 'Bearer token' });
      if (failure === 'join')
        joined.mockRejectedValue(new Error('join failed'));
      const verification: AccessTokenVerification = {
        status: 'valid',
        user: CUSTOMER,
      };
      const middleware = gatewayOf([], verification, {
        verify: () =>
          failure === 'verify'
            ? Promise.reject(new Error('verification failed'))
            : Promise.resolve(verification),
      });
      const error = await new Promise<Error | undefined>((resolve) =>
        middleware(socket, resolve),
      );
      expect(error).toBeInstanceOf(Error);
    }
  });

  it('disconnects at verified expiry and clears the timer when the client leaves', async () => {
    jest.useFakeTimers();
    try {
      for (const leaveEarly of [false, true]) {
        const { socket, disconnected, leave } = client({
          authorization: 'Bearer token',
        });
        const middleware = gatewayOf([], {
          status: 'valid',
          user: CUSTOMER,
          expiresAt: Date.now() + 1000,
        });
        await admit(middleware, socket);
        if (leaveEarly) {
          leave();
        }
        jest.advanceTimersByTime(999);
        expect(disconnected).not.toHaveBeenCalled();
        jest.advanceTimersByTime(1);
        if (leaveEarly) expect(disconnected).not.toHaveBeenCalled();
        else expect(disconnected).toHaveBeenCalledWith(true);
        expect(jest.getTimerCount()).toBe(0);
      }
    } finally {
      jest.useRealTimers();
    }
  });

  it('counts a joined socket in presence in its room, and stops counting it when it leaves', async () => {
    const presence = presenceDouble();
    const { socket, leave } = client({ authorization: 'Bearer token' });
    const middleware = gatewayOf(
      [],
      { status: 'valid', user: CUSTOMER },
      undefined,
      false,
      presence.service,
    );
    await new Promise<void>((resolve) => middleware(socket, () => resolve()));
    // Admitted, not yet connected: a client that drops here never counts.
    expect(presence.connected).not.toHaveBeenCalled();
    connections.get(middleware)?.(socket);
    expect(presence.connected).toHaveBeenCalledWith('socket-1', 'user:user-1');
    expect(presence.disconnected).not.toHaveBeenCalled();
    leave();
    expect(presence.disconnected).toHaveBeenCalledWith('socket-1');
  });

  it('counts nothing for a client that dropped during the handshake, and arms no expiry timer', async () => {
    jest.useFakeTimers();
    try {
      const presence = presenceDouble();
      const { socket } = client({ authorization: 'Bearer token' });
      const middleware = gatewayOf(
        [],
        { status: 'valid', user: CUSTOMER, expiresAt: Date.now() + 1000 },
        undefined,
        false,
        presence.service,
      );
      // `next()` ran, but the client is gone: socket.io emits no `connection`.
      await new Promise<void>((resolve) => middleware(socket, () => resolve()));
      expect(presence.connected).not.toHaveBeenCalled();
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });

  it('hands the namespace sockets to presence, so the refresher can drop sockets that are gone', () => {
    const presence = presenceDouble();
    gatewayOf([], { status: 'invalid' }, undefined, false, presence.service);
    expect(presence.watch).toHaveBeenCalledWith(expect.any(Map));
  });

  it('counts no presence for a refused connection', async () => {
    const presence = presenceDouble();
    const { socket } = client({ authorization: 'Bearer token' });
    const middleware = gatewayOf(
      [],
      { status: 'invalid' },
      undefined,
      false,
      presence.service,
    );
    await new Promise<void>((resolve) => middleware(socket, () => resolve()));
    expect(presence.connected).not.toHaveBeenCalled();
  });

  it('refuses a suspended vendor before joining its room', async () => {
    const { socket, joined } = client({ authorization: 'Bearer token' });
    const verification: AccessTokenVerification = {
      status: 'valid',
      user: VENDOR,
    };
    const middleware = gatewayOf(
      [],
      verification,
      verifierOf(verification),
      true,
    );
    const error = await new Promise<Error | undefined>((resolve) =>
      middleware(socket, resolve),
    );
    expect(error).toBeInstanceOf(Error);
    expect(joined).not.toHaveBeenCalled();
  });

  it('refuses a connection with no access token', async () => {
    const { verdict, joined } = await connect();
    expect(verdict).toBeInstanceOf(Error);
    expect(joined).not.toHaveBeenCalled();
  });

  it('refuses an invalid and an expired token alike', async () => {
    for (const status of ['invalid', 'expired'] as const) {
      const { verdict, joined } = await connect({
        authorization: 'Bearer a-token',
        verification: { status },
      });
      expect(verdict).toBeInstanceOf(Error);
      expect(joined).not.toHaveBeenCalled();
    }
  });

  it('refuses a browser origin the CORS list does not name, wildcard or not', async () => {
    // An origin the list holds exactly is accepted below; anything else, refused.
    const refused = await connect({
      authorization: 'Bearer a-token',
      origin: 'https://dashboard.example.com',
      verification: { status: 'valid', user: CUSTOMER },
    });
    expect(refused.verdict).toBeInstanceOf(Error);
    expect(refused.joined).not.toHaveBeenCalled();

    const listed = await connect({
      authorization: 'Bearer a-token',
      origin: 'https://dashboard.example.com',
      corsOrigins: ['https://dashboard.example.com'],
      verification: { status: 'valid', user: CUSTOMER },
    });
    expect(listed.verdict).toBeUndefined();
    expect(listed.joined).toHaveBeenCalledWith('user:user-1');

    const wildcard = await connect({
      authorization: 'Bearer a-token',
      origin: 'https://anywhere.example.com',
      corsOrigins: ['*'],
      verification: { status: 'valid', user: CUSTOMER },
    });
    expect(wildcard.verdict).toBeUndefined();
  });

  it('accepts a connection without an Origin header, as the apps and the dashboard relay send none', async () => {
    const { verdict, joined } = await connect({
      authorization: 'Bearer a-token',
      verification: { status: 'valid', user: CUSTOMER },
    });
    expect(verdict).toBeUndefined();
    expect(joined).toHaveBeenCalledWith('user:user-1');
  });

  it('takes the token from the handshake auth payload as well as the header', async () => {
    const { verdict, joined } = await connect({
      auth: { token: 'the-token' },
      verification: { status: 'valid', user: CUSTOMER },
    });
    expect(verdict).toBeUndefined();
    expect(joined).toHaveBeenCalledWith('user:user-1');
  });

  it('joins each audience in its own room, derived from the token', async () => {
    const cases: [AuthenticatedUser, string][] = [
      [CUSTOMER, 'user:user-1'],
      [ADMIN, 'admin:orders'],
      [VENDOR, 'vendor:vendor-1'],
      [KITCHEN, 'kitchen:vendor-1'],
    ];
    for (const [user, room] of cases) {
      const { verdict, joined } = await connect({
        authorization: 'Bearer a-token',
        verification: { status: 'valid', user },
      });
      expect(verdict).toBeUndefined();
      expect(joined).toHaveBeenCalledWith(room);
    }
  });

  it('refuses a vendor or kitchen token that carries no organisation, rather than a shared room', async () => {
    const staffless: AuthenticatedUser = { ...VENDOR, organisationId: null };
    const { verdict, joined } = await connect({
      authorization: 'Bearer a-token',
      verification: { status: 'valid', user: staffless },
    });
    expect(verdict).toBeInstanceOf(Error);
    expect(joined).not.toHaveBeenCalled();
    expect(roomOf(staffless)).toBeNull();
  });
});
