import { REDIRECT_METADATA } from '@nestjs/common/constants';
import { AppValidationPipe } from '@common/pipes/app-validation.pipe';
import { CharityWebPaymentReturnParamDto } from '../dto/charity-web-payment-return-param.dto';
import { CharityWebPaymentReturnController } from './charity-web-payment-return.controller';

const CONTRIBUTION_ID = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';

describe('CharityWebPaymentReturnController', () => {
  const controller = new CharityWebPaymentReturnController({
    activeProvider: 'fake',
    deploymentEnv: 'development',
    publicBaseUrl: undefined,
    webBaseUrl: 'https://shop.example',
  });

  it.each(['get', 'post'] as const)(
    'redirects %s with 303 for Arabic, English, and unknown locales without trusting the request',
    (method) => {
      expect(
        Reflect.getMetadata(
          REDIRECT_METADATA,
          Object.getOwnPropertyDescriptor(
            CharityWebPaymentReturnController.prototype,
            method,
          )?.value as object,
        ),
      ).toMatchObject({ statusCode: 303 });

      expect(
        controller[method]({
          provider: 'geidea',
          contributionId: CONTRIBUTION_ID,
          locale: 'ar',
        }),
      ).toEqual({
        url: `https://shop.example/ar/charity/result?contributionId=${CONTRIBUTION_ID}`,
      });

      expect(
        controller[method]({
          provider: 'geidea',
          contributionId: CONTRIBUTION_ID,
          locale: 'en',
        }),
      ).toEqual({
        url: `https://shop.example/en/charity/result?contributionId=${CONTRIBUTION_ID}`,
      });

      expect(
        controller[method]({
          provider: 'geidea',
          contributionId: CONTRIBUTION_ID,
          locale: 'fr',
        }),
      ).toEqual({
        url: `https://shop.example/ar/charity/result?contributionId=${CONTRIBUTION_ID}`,
      });

      expect(
        controller[method]({
          provider: 'geidea',
          contributionId: CONTRIBUTION_ID,
          locale: '//evil.example',
        }),
      ).toEqual({
        url: `https://shop.example/ar/charity/result?contributionId=${CONTRIBUTION_ID}`,
      });
    },
  );

  it.each(['get', 'post'] as const)(
    'answers SERVICE_UNAVAILABLE on %s when WEB_PUBLIC_BASE_URL is not configured',
    (method) => {
      const unconfigured = new CharityWebPaymentReturnController({
        activeProvider: 'fake',
        deploymentEnv: 'development',
        publicBaseUrl: undefined,
      });
      let caught: unknown;
      try {
        unconfigured[method]({
          provider: 'geidea',
          contributionId: CONTRIBUTION_ID,
          locale: 'ar',
        });
      } catch (error) {
        caught = error;
      }
      expect(caught).toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
    },
  );

  it('validates contributionId as a UUID through AppValidationPipe', async () => {
    const pipe = new AppValidationPipe();
    const metadata = {
      type: 'param' as const,
      metatype: CharityWebPaymentReturnParamDto,
    };

    await expect(
      pipe.transform(
        {
          provider: 'geidea',
          contributionId: CONTRIBUTION_ID,
          locale: 'en',
        },
        metadata,
      ),
    ).resolves.toMatchObject({
      provider: 'geidea',
      contributionId: CONTRIBUTION_ID,
      locale: 'en',
    });

    await expect(
      pipe.transform(
        {
          provider: 'geidea',
          contributionId: 'not-a-uuid',
          locale: 'en',
        },
        metadata,
      ),
    ).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [expect.objectContaining({ field: 'contributionId' })],
    });
  });
});
