import type { Namespace, Socket } from 'socket.io';
import type { AccessTokenVerification } from '@common/auth/access-token-verification.type';
import type { AccessTokenVerifier } from '@common/auth/access-token-verifier.interface';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import type { HttpConfig } from '@config/http-config.type';
import { roomOf } from './realtime-rooms';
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
}): { socket: Socket; joined: jest.SpyInstance } {
  const joined = jest.fn(() => Promise.resolve());
  const socket = {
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
  } as unknown as Socket;
  return { socket, joined };
}

/** A verifier double: every token is the given verification. */
function verifierOf(
  verification: AccessTokenVerification,
): AccessTokenVerifier {
  return { verify: () => Promise.resolve(verification) };
}

type Middleware = (socket: Socket, next: (err?: Error) => void) => void;

/** The gateway with its namespace middleware registered, exactly as afterInit leaves it. */
function gatewayOf(
  corsOrigins: string[],
  verification: AccessTokenVerification,
): Middleware {
  const registered: Middleware[] = [];
  const namespace = {
    use: (middleware: Middleware) => {
      registered.push(middleware);
    },
  };
  const gateway = new RealtimeGateway(
    verifierOf(verification),
    { ...HTTP, corsOrigins },
    new RealtimeService(),
  );
  gateway.afterInit(namespace as unknown as Namespace);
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
