import { Global, Module } from '@nestjs/common';
import { RealtimeService } from './realtime.service';
import { REALTIME } from './realtime.token';

/**
 * The realtime publishing port, global like the event bus: every module can publish
 * through it; only this folder knows the transport exists (`DECISIONS.md`,
 * "Realtime"). The gateway class lives here too, but it is NOT a provider of this
 * module: its handshake verifies the access token, so it needs the auth module's
 * `ACCESS_TOKEN_VERIFIER` binding, and infra may not import modules (R3). AppModule,
 * the entry that wires the whole application, registers the gateway in its own
 * providers where that binding is visible (`app.module.ts`).
 *
 * One process, one socket server: the API's one instance serves every connection.
 * The deployment runs a single API instance (render.yaml; workers, when enabled, run
 * in this same process), and no order change originates anywhere else — the only
 * queue is media cleanup. If that ever changes, this is the one place to adapt: a
 * socket.io Redis adapter on the namespace, or the publishing moved behind it, keeps
 * the port and the modules untouched.
 */
@Global()
@Module({
  providers: [
    RealtimeService,
    { provide: REALTIME, useExisting: RealtimeService },
  ],
  // The service class itself too: the gateway (an AppModule provider, R3) attaches the
  // namespace to it in afterInit, which the REALTIME port alone cannot express.
  exports: [REALTIME, RealtimeService],
})
export class RealtimeModule {}
