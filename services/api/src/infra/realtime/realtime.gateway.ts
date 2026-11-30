import { Inject, Logger } from '@nestjs/common';
import type { Namespace, Socket } from 'socket.io';
import { WebSocketGateway } from '@nestjs/websockets';
import { ACCESS_TOKEN_VERIFIER } from '@common/auth/access-token-verifier.constants';
import type { AccessTokenVerifier } from '@common/auth/access-token-verifier.interface';
import { CORS_WILDCARD } from '@config/is-cors-origin';
import { httpConfig } from '@config/http.config';
import type { HttpConfig } from '@config/http-config.type';
import { roomOf } from './realtime-rooms';
import { REALTIME_NAMESPACE } from './realtime.constants';
import { RealtimeService } from './realtime.service';

/** The handshake: `Authorization: Bearer <token>` or `{ auth: { token } }`, never the URL. */
const BEARER = /^Bearer +([^\s]+)$/i;

/**
 * The realtime gateway (ORD-API-3's socket, `DECISIONS.md` "Realtime"): one socket.io
 * namespace on the API's own HTTP server. Connections are authenticated like every
 * route: the access token is verified by the same port the HTTP guard uses, and the
 * one room the connection joins is derived from what the token says — the client
 * never names a room, and the gateway handles no client message at all, so a
 * connection can neither subscribe to another identity nor send anything.
 *
 * The origin rule for browsers, stricter than nothing and matching the HTTP CORS:
 * a request with an `Origin` header (a browser: the mobile app and the dashboard's
 * server-side relay send none) must name an origin in `CORS_ORIGINS` exactly — or the
 * list must be `*`, which the environment refuses in production. With no list
 * configured every browser origin is refused, so no wildcard access with credentials
 * can ever happen.
 *
 * As with the HTTP guard (`authentication.guard.ts`), the token alone decides: a
 * signed-out or disabled user keeps their socket until the token expires, which is
 * the documented policy — their refetches then fail and the clients sign out. A
 * connection with a missing, invalid or expired token, or a vendor/kitchen token
 * without its organisation, is refused at once (`disconnect(true)`); the token
 * value is never logged.
 */
@WebSocketGateway({ namespace: REALTIME_NAMESPACE })
export class RealtimeGateway {
  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    @Inject(ACCESS_TOKEN_VERIFIER)
    private readonly tokens: AccessTokenVerifier,
    @Inject(httpConfig.KEY)
    private readonly http: Pick<HttpConfig, 'corsOrigins'>,
    private readonly realtime: RealtimeService,
  ) {}

  afterInit(namespace: Namespace): void {
    this.realtime.attach(namespace);
  }

  async handleConnection(client: Socket): Promise<void> {
    const origin = client.handshake.headers.origin;
    if (
      origin !== undefined &&
      !this.http.corsOrigins.includes(CORS_WILDCARD) &&
      !this.http.corsOrigins.includes(origin)
    ) {
      this.logger.warn(
        { origin: client.handshake.headers.origin },
        'Socket refused: an origin CORS_ORIGINS does not list',
      );
      client.disconnect(true);
      return;
    }
    const token =
      BEARER.exec(client.handshake.headers.authorization ?? '')?.[1] ??
      (typeof client.handshake.auth?.token === 'string'
        ? client.handshake.auth.token
        : undefined);
    if (token === undefined) {
      this.logger.warn('Socket refused: no access token on the handshake');
      client.disconnect(true);
      return;
    }
    const verification = await this.tokens.verify(token);
    if (verification.status !== 'valid') {
      // expired and invalid alike: the client signs in again or refreshes.
      this.logger.warn(
        { status: verification.status },
        'Socket refused: the access token could not be verified',
      );
      client.disconnect(true);
      return;
    }
    const room = roomOf(verification.user);
    if (room === null) {
      this.logger.error(
        { audience: verification.user.audience },
        'Socket refused: a staff token without an organisation',
      );
      client.disconnect(true);
      return;
    }
    await client.join(room);
    this.logger.debug(
      { room, audience: verification.user.audience },
      'Socket joined its room',
    );
  }
}
