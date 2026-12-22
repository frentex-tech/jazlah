import { randomUUID } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication, Type } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import type { Queue } from 'bullmq';
import { loadEnv } from '@config/load-env';
import { queueConfig } from '@config/queue.config';
import { redisConfig } from '@config/redis.config';
import { provideWorkers } from '@infra/queue/provide-workers';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { MEDIA_CLEANUP_SCOPE } from '@modules/media/media-cleanup-scope.constants';
import { AppModule } from '../../src/app.module';
import { APPLICATION_SCHEDULERS } from './application-schedulers.constants';
import { enableWorkers } from './enable-workers';
import { PROBE_JOB_OPTIONS, PROBE_QUEUES } from './queue-probe.constants';
import { QueueProbeProcessor } from './queue-probe.processor';
import { StalledProbeProcessor } from './stalled-probe.processor';
import { StuckProbeProcessor } from './stuck-probe.processor';

/**
 * The real application plus the test-only probe queues and processors, registered the
 * way a module registers its own (`provideWorkers`). No worker runs, the probes' and the
 * application's alike (QUEUE_WORKERS_ENABLED is false in e2e runs), except those listed
 * in `workers`. `redisUrl` replaces REDIS_URL (for example a TCP proxy the test can stop).
 * `workersEnabledByConfig` instead turns every worker on the way production does:
 * QUEUE_WORKERS_ENABLED true in the queue config and no test override, so each worker
 * comes from `provideWorkers`' factory (the application's own processors start too).
 * Such an app stays out of the other suites' way (#781): it has its own Redis key
 * prefix inside the run's, so its workers never take another suite's jobs, and the
 * application schedulers (APPLICATION_SCHEDULERS) stay off, so no feed sweeps the
 * shared test database.
 * As in createHttpApp, the media cleanup acts only on uploads owned by this app's own
 * random id (MEDIA_CLEANUP_SCOPE): the application's cleanup worker, started by
 * `workersEnabledByConfig`, never removes another suite's expired upload.
 * Returns once the probe queues are connected.
 */
export async function createQueueProbeApp(
  options: Readonly<{
    redisUrl?: string;
    workers?: readonly Type[];
    workersEnabledByConfig?: boolean;
  }> = {},
): Promise<INestApplication> {
  let builder = Test.createTestingModule({
    imports: [
      AppModule,
      QueueRegistrationModule.register(
        { name: PROBE_QUEUES.probe, defaultJobOptions: PROBE_JOB_OPTIONS },
        { name: PROBE_QUEUES.stuck, defaultJobOptions: PROBE_JOB_OPTIONS },
        { name: PROBE_QUEUES.stalled, defaultJobOptions: PROBE_JOB_OPTIONS },
        { name: PROBE_QUEUES.defaults },
      ),
    ],
    providers: provideWorkers(
      QueueProbeProcessor,
      StuckProbeProcessor,
      StalledProbeProcessor,
    ),
  });
  builder = builder
    .overrideProvider(MEDIA_CLEANUP_SCOPE)
    .useValue({ ownerId: randomUUID() });
  builder = enableWorkers(builder, options.workers ?? []);
  const isolated = options.workersEnabledByConfig === true;
  if (isolated) {
    builder = builder
      .overrideProvider(queueConfig.KEY)
      .useValue({ ...queueConfig(), workersEnabled: true });
    assertEverySchedulerListed();
    for (const scheduler of APPLICATION_SCHEDULERS) {
      builder = builder.overrideProvider(scheduler).useValue({});
    }
  }
  if (options.redisUrl !== undefined || isolated) {
    const env = loadEnv();
    builder = builder.overrideProvider(redisConfig.KEY).useValue({
      url: options.redisUrl ?? env.REDIS_URL,
      // Inside the run's prefix, so scripts/e2e.mjs still deletes its keys.
      keyPrefix: isolated
        ? `${env.REDIS_KEY_PREFIX}:probe-${randomUUID()}`
        : env.REDIS_KEY_PREFIX,
    });
  }
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  // As a load balancer waits for readiness: the probe queues' connections are open
  // before a test adds a job, so the bounded add (QUEUE_ADD_TIMEOUT_MS) measures Redis,
  // not a first connection slowed by every suite starting at once.
  await Promise.all(
    Object.values(PROBE_QUEUES).map((name) =>
      app.get<Queue>(getQueueToken(name)).waitUntilReady(),
    ),
  );
  return app;
}

/** Fails when a scheduler file exists that APPLICATION_SCHEDULERS does not list. */
function assertEverySchedulerListed(): void {
  const files = readdirSync(join(__dirname, '..', '..', 'src', 'modules'), {
    recursive: true,
    encoding: 'utf8',
  }).filter((file) => file.endsWith('.scheduler.ts'));
  if (files.length !== APPLICATION_SCHEDULERS.length) {
    throw new Error(
      `APPLICATION_SCHEDULERS lists ${APPLICATION_SCHEDULERS.length} schedulers, src/modules has ${files.length}: add the new one (#781).`,
    );
  }
}
