import { REDIRECT_METADATA } from '@nestjs/common/constants';
import { WebPaymentReturnController } from './web-payment-return.controller';

describe('browser payment return', () => {
  const controller = new WebPaymentReturnController({
    activeProvider: 'fake',
    deploymentEnv: 'development',
    publicBaseUrl: undefined,
    webBaseUrl: 'https://shop.example',
  });
  it.each(['get', 'post'] as const)(
    'redirects %s without trusting the return',
    (method) => {
      expect(
        Reflect.getMetadata(
          REDIRECT_METADATA,
          Object.getOwnPropertyDescriptor(
            WebPaymentReturnController.prototype,
            method,
          )?.value as object,
        ),
      ).toMatchObject({ statusCode: 303 });
      expect(controller[method]('unknown&status=paid', 'en')).toEqual({
        url: 'https://shop.example/en/checkout/result?orderId=unknown%26status%3Dpaid',
      });
      expect(controller[method]('unknown', '//evil.example')).toEqual({
        url: 'https://shop.example/ar/checkout/result?orderId=unknown',
      });
    },
  );
});
