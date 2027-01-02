import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { PaymentsConfig } from '@config/payments-config.type';
import { AnimalDepositReturnController } from './animal-deposit-return.controller';

describe('AnimalDepositReturnController', () => {
  const animalId = '3f6d1c2a-9b1e-4c3e-a7c0-1e2f3a4b5c6d';

  function controller(webBaseUrl?: string) {
    return new AnimalDepositReturnController({
      webBaseUrl,
    } as PaymentsConfig);
  }

  it('redirects GET and POST to the localized storefront animal result page', () => {
    const ctrl = controller('https://jazla-sa.com');

    expect(ctrl.get({ provider: 'geidea', animalId, locale: 'en' })).toEqual({
      url: `https://jazla-sa.com/en/animals/result?animalId=${animalId}`,
    });
    expect(ctrl.post({ provider: 'geidea', animalId, locale: 'ar' })).toEqual({
      url: `https://jazla-sa.com/ar/animals/result?animalId=${animalId}`,
    });
    expect(ctrl.get({ provider: 'geidea', animalId, locale: 'fr' })).toEqual({
      url: `https://jazla-sa.com/ar/animals/result?animalId=${animalId}`,
    });
  });

  it('throws SERVICE_UNAVAILABLE when webBaseUrl is not configured', () => {
    const ctrl = controller(undefined);

    expect(() =>
      ctrl.get({ provider: 'geidea', animalId, locale: 'ar' }),
    ).toThrow(new AppError(ErrorCode.SERVICE_UNAVAILABLE));
  });
});
