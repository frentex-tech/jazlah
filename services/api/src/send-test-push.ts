import { randomUUID } from 'node:crypto';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { z } from 'zod';
import { EnvValidationError } from '@config/env-validation.error';
import { testPushEnabled } from '@config/load-env';
import { DbContext } from '@infra/database/db-context';
import { PushService } from '@integrations/push';
import { SendTestPushModule } from './send-test-push.module';

const TEST_COPY = {
  ar: { title: 'اختبار إشعار جزلة', body: 'هذا إشعار اختباري.' },
  en: { title: 'Jazlah push test', body: 'This is a test notification.' },
};

async function main(userId: string | undefined): Promise<number> {
  await ConfigModule.envVariablesLoaded;
  if (!testPushEnabled()) {
    process.stderr.write(
      'push:send-test requires NODE_ENV=development and PUSH_PROVIDER=fcm.\n',
    );
    return 1;
  }
  const id = z.uuid().safeParse(userId);
  if (!id.success) {
    process.stderr.write('Usage: pnpm push:send-test <userId> (UUID)\n');
    return 1;
  }

  const app = await NestFactory.createApplicationContext(SendTestPushModule, {
    logger: false,
    abortOnError: false,
  });
  try {
    const user = await app.get(DbContext).client.user.findUnique({
      where: { id: id.data },
      select: {
        devices: { select: { token: true } },
        customerProfile: { select: { preferredLanguage: true } },
      },
    });
    if (!user?.devices.length) {
      process.stderr.write('No registered devices for that user.\n');
      return 1;
    }
    const results = await app.get(PushService).send(
      {
        notificationId: randomUUID(),
        destinations: user.devices.map(({ token }) => token),
        ...TEST_COPY[user.customerProfile?.preferredLanguage ?? 'ar'],
      },
      new AbortController().signal,
    );

    const accepted = results.filter((result) => result.accepted).length;
    process.stdout.write(
      `Push accepted by FCM for ${accepted} of ${user.devices.length} devices.\n`,
    );
    return accepted === user.devices.length ? 0 : 1;
  } finally {
    await app.close();
  }
}

void main(process.argv[2]).then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    process.stderr.write(
      error instanceof EnvValidationError
        ? `${error.message}\n`
        : 'Test push failed. Check the push runbook.\n',
    );
    process.exitCode = 1;
  },
);
