import {
  Controller,
  Get,
  Header,
  Inject,
  Logger,
  Param,
  Post,
  Redirect,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from '@common/decorators/public.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  FAKE_PAYMENT_SESSIONS,
  type FakePaymentSessions,
} from '@integrations/payments';

@ApiExcludeController()
@Public()
@Controller('webhooks/payments/fake')
export class FakePaymentPagesController {
  private readonly logger = new Logger(FakePaymentPagesController.name);

  constructor(
    @Inject(FAKE_PAYMENT_SESSIONS)
    private readonly sessions: FakePaymentSessions | null,
  ) {}

  @Get('session/:id')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  page(@Param() { id }: IdParamDto): string {
    const session = this.sessions?.session(id);
    if (!session) throw new AppError(ErrorCode.NOT_FOUND);
    const arabic = session.lang === 'ar';
    return `<!doctype html><html lang="${session.lang}" dir="${arabic ? 'rtl' : 'ltr'}">
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
      <title>${arabic ? 'تجربة الدفع' : 'Test payment'}</title></head>
      <body><main><h1>${arabic ? 'تجربة الدفع' : 'Test payment'}</h1>
      <p><bdi>${session.amount.toSarDecimal()}</bdi> ${arabic ? 'ر.س' : 'SAR'}</p>
      <form method="post" action="./${id}/approve"><button>${arabic ? 'قبول' : 'Approve'}</button></form>
      <form method="post" action="./${id}/decline"><button>${arabic ? 'رفض' : 'Decline'}</button></form>
      </main></body></html>`;
  }

  @Post('session/:id/approve')
  @Redirect(undefined, 303)
  approve(@Param() { id }: IdParamDto) {
    return this.complete(id, 'captured');
  }

  @Post('session/:id/decline')
  @Redirect(undefined, 303)
  decline(@Param() { id }: IdParamDto) {
    return this.complete(id, 'failed');
  }

  @Get('return/:id')
  @Header('Cache-Control', 'no-store')
  returned(): void {
    if (this.sessions === null) throw new AppError(ErrorCode.NOT_FOUND);
  }

  /** Where the fake sends the customer back after paying for charity shares (QA M-5). */
  @Get('return/charity/:id')
  @Header('Cache-Control', 'no-store')
  returnedFromCharity(): void {
    this.returned();
  }

  /** Where the fake sends the customer back after paying an animal's deposit (animals.md §4.2). */
  @Get('return/animal/:id')
  @Header('Cache-Control', 'no-store')
  returnedFromAnimal(): void {
    this.returned();
  }

  /** Where the fake sends the customer back after paying a visit fee. */
  @Get('return/visit/:id')
  @Header('Cache-Control', 'no-store')
  returnedFromVisit(): void {
    this.returned();
  }

  private async complete(id: string, decision: 'captured' | 'failed') {
    const callback = this.sessions?.resolve(id, decision);
    if (!callback) throw new AppError(ErrorCode.NOT_FOUND);
    for (const last of [false, true]) {
      try {
        const result = await fetch(callback.callbackUrl, {
          method: 'POST',
          headers: { ...callback.headers, 'content-type': 'application/json' },
          body: callback.rawBody.toString('utf8'),
          redirect: 'error',
          signal: AbortSignal.timeout(3_000),
        });
        await result.body?.cancel();
        if (result.ok) break;
        if (result.status < 500 || last) {
          this.logger.warn(
            { paymentId: id },
            'Fake payment callback was refused',
          );
          break;
        }
      } catch {
        if (last)
          this.logger.warn(
            { paymentId: id },
            'Fake payment callback unavailable',
          );
      }
    }
    return { url: callback.returnUrl };
  }
}
