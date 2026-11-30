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
 * This supports writers and gateway in one API process. render.yaml is a reference,
 * not evidence of live instance counts. Replicas need shared publication and a
 * Socket.IO adapter; standalone writers also need domain-event transport. Redis
 * and BullMQ alone do not forward the in-process after-commit events.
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
