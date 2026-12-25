import { Inject, Logger, Optional } from '@nestjs/common';
import { VENDOR_STATUS_CHECKER } from '@common/auth/vendor-status-checker.constants';
import type { VendorStatusChecker } from '@common/auth/vendor-status-checker.interface';
import type { Namespace, Socket } from 'socket.io';
import { WebSocketGateway } from '@nestjs/websockets';
import { ACCESS_TOKEN_VERIFIER } from '@common/auth/access-token-verifier.constants';
import type { AccessTokenVerifier } from '@common/auth/access-token-verifier.interface';
import { CORS_WILDCARD } from '@config/is-cors-origin';
import { httpConfig } from '@config/http.config';
import type { HttpConfig } from '@config/http-config.type';
import { roomOf } from './realtime-rooms';
import { REALTIME_NAMESPACE } from './realtime.constants';
import { RealtimePresenceService } from './realtime-presence.service';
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
 * without its organisation, is refused on the namespace's connect middleware, which
 * answers the handshake with a CONNECT_ERROR before any connection exists (a plain
 * `disconnect(true)` in `handleConnection` would instead let the client see a
 * completed connect first, and socket.io never reconnects after the server ends it);
 * the token value is never logged. Each connected socket is counted in presence
 * (`realtime-presence.service.ts`) from the namespace's `connection` event until its
 * `disconnect`: a client that drops during the handshake never connects, gets no
 * `disconnect`, and so is never counted.
 */
@WebSocketGateway({ namespace: REALTIME_NAMESPACE })
export class RealtimeGateway {
  private readonly logger = new Logger(RealtimeGateway.name);
  /** What the handshake decided for each admitted socket, read once it connects. */
  private readonly admitted = new WeakMap<
    Socket,
    { room: string; expiresAt: number | undefined }
  >();

  constructor(
    @Inject(ACCESS_TOKEN_VERIFIER)
    private readonly tokens: AccessTokenVerifier,
    @Inject(httpConfig.KEY)
    private readonly http: Pick<HttpConfig, 'corsOrigins'>,
    private readonly realtime: RealtimeService,
    private readonly presence: RealtimePresenceService,
    @Optional()
    @Inject(VENDOR_STATUS_CHECKER)
    private readonly vendors?: VendorStatusChecker,
  ) {}

  afterInit(namespace: Namespace): void {
    this.realtime.attach(namespace);
    // The only way in: refuses the handshake (CONNECT_ERROR at the client) or joins
    // the one room the token allows, before the connection is ever acknowledged.
    namespace.use((client, next) => {
      void this.handshake(client)
        .then((refusal) => {
          if (refusal === null) {
            next();
          } else {
            next(new Error(refusal));
          }
        })
        .catch(() => {
          this.logger.error('Socket refused: handshake dependency failed');
          next(new Error('handshake unavailable'));
        });
    });
    this.presence.watch(namespace.sockets);
    namespace.on('connection', (client: Socket) => this.connected(client));
  }

  /** A socket the handshake admitted is connected: counted in presence until it leaves, closed at its token's expiry. */
  private connected(client: Socket): void {
    const admitted = this.admitted.get(client);
    if (admitted === undefined) {
      return;
    }
    this.presence.connected(client.id, admitted.room);
    let expiry: NodeJS.Timeout | undefined;
    if (admitted.expiresAt !== undefined) {
      expiry = setTimeout(
        () => client.disconnect(true),
        Math.max(0, admitted.expiresAt - Date.now()),
      );
      expiry.unref();
    }
    client.once('disconnect', () => {
      clearTimeout(expiry);
      this.presence.disconnected(client.id);
    });
  }

  /**
   * The handshake's verdict: null when the connection may join its room, or the
   * refusal its client sees as CONNECT_ERROR. Everything here is derived from the
   * verified token — the client never names a room.
   */
  private async handshake(client: Socket): Promise<string | null> {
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
      return 'the origin is not allowed';
    }
    const token =
      BEARER.exec(client.handshake.headers.authorization ?? '')?.[1] ??
      (typeof client.handshake.auth?.token === 'string'
        ? client.handshake.auth.token
        : undefined);
    if (token === undefined) {
      this.logger.warn('Socket refused: no access token on the handshake');
      return 'no access token on the handshake';
    }
    const verification = await this.tokens.verify(token);
    if (verification.status !== 'valid') {
      // expired and invalid alike: the client signs in again or refreshes.
      this.logger.warn(
        { status: verification.status },
        'Socket refused: the access token could not be verified',
      );
      return 'the access token could not be verified';
    }
    const room = roomOf(verification.user);
    if (room === null) {
      this.logger.error(
        { audience: verification.user.audience },
        'Socket refused: a staff token without an organisation',
      );
      return 'a staff token without its organisation';
    }
    if (verification.user.audience === 'vendor') {
      const vendorId = verification.user.organisationId;
      if (
        !this.vendors ||
        vendorId === null ||
        (await this.vendors.isSuspended(vendorId))
      ) {
        return 'the vendor is unavailable';
      }
    }
    await client.join(room);
    this.admitted.set(client, { room, expiresAt: verification.expiresAt });
    this.logger.debug(
      { room, audience: verification.user.audience },
      'Socket joined its room',
    );
    return null;
  }
}
