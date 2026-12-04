import { NestFactory } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { AppError } from '@common/errors/app-error';
import { EnvValidationError } from '@config/env-validation.error';
import { loadEnv } from '@config/load-env';
import { PaymentProviderService } from '@integrations/payments';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import { GeideaRefundCheckModule } from './geidea-refund-check.module';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

/**
 * `pnpm payments:geidea-refund-check <paymentId>`: a manual sandbox check of the Geidea
 * refund (docs/geidea-sandbox.md). It fully refunds one captured Geidea attempt through the
 * payment port (`PaymentProvider.refund`), exactly as a late capture would, and prints the
 * provider's answer. A second run shows the query-first rule: Geidea already reports the
 * amount refunded, so no refund call is made.
 *
 * Provider side only: it writes nothing to the database (the attempt stays `captured`), so
 * it is a test tool, never an operations path. Refused when DEPLOYMENT_ENV is production.
 * It prints our IDs, Geidea's order ID and the result, never credentials or card data.
 * Exit code 0 on success, 1 otherwise.
 */
async function main(argument: string | undefined): Promise<number> {
  if (argument === undefined || !UUID.test(argument)) {
    process.stderr.write(
      'usage: pnpm payments:geidea-refund-check <paymentId>\nThe payment ID of a captured Geidea sandbox attempt.\n',
    );
    return 1;
  }
  await ConfigModule.envVariablesLoaded;
  const env = loadEnv();
  if (env.DEPLOYMENT_ENV === 'production') {
    process.stderr.write('Refused: this check never runs in production.\n');
    return 1;
  }
  const app = await NestFactory.createApplicationContext(
    GeideaRefundCheckModule,
    { logger: ['error', 'warn'], abortOnError: false },
  );
  try {
    const payments = app.get<PaymentRepository>(PAYMENT_REPOSITORY);
    const payment = await payments.find(argument);
    if (payment === null || payment.provider !== 'geidea') {
      process.stderr.write(`No Geidea payment ${argument}.\n`);
      return 1;
    }
    if (payment.status !== 'captured' && payment.status !== 'refunded') {
      process.stderr.write(
        `Payment ${payment.id} is ${payment.status}: only a captured attempt can be refunded.\n`,
      );
      return 1;
    }
    const result = await app
      .get(PaymentProviderService)
      .forProvider(payment.provider)
      .refund(payment.id, payment.providerRef ?? payment.id, payment.amount);
    process.stdout.write(
      `${JSON.stringify({
        paymentId: payment.id,
        amount: payment.amount.toSarDecimal(),
        geideaOrderId: result.providerRef,
        status: result.status,
      })}\n`,
    );
    return 0;
  } finally {
    await app.close();
  }
}

main(process.argv[2]).then(
  (code) => process.exit(code),
  (error: unknown) => {
    const text =
      error instanceof EnvValidationError
        ? error.message
        : error instanceof AppError
          ? `Refund failed: ${error.code} (see the warn/error log above)`
          : error instanceof Error
            ? (error.stack ?? error.message)
            : String(error);
    process.stderr.write(`${text}\n`);
    process.exit(1);
  },
);
