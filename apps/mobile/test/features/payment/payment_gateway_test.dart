import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/features/payment/data/payment_gateway.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:webview_flutter/webview_flutter.dart';

void main() {
  const action = PaymentAction(
    paymentId: 'pay-1',
    method: PaymentMethodCode.mada,
    amount: 12300,
    redirectUrl: 'https://gateway.test/3ds/pay-1',
    returnUrl: 'jazlah://checkout/pay/o-1/return',
  );

  test('the hosted page navigates freely until it reaches the return url, which ends the step', () {
    var returned = 0;
    void back() => returned++;
    expect(hostedNavigation('https://gateway.test/3ds/pay-1', action, back), NavigationDecision.navigate);
    expect(hostedNavigation('https://acs.bank.test/challenge?x=1', action, back), NavigationDecision.navigate);
    expect(returned, 0);
    expect(hostedNavigation('jazlah://checkout/pay/o-1/return?status=paid', action, back), NavigationDecision.prevent);
    expect(returned, 1);
  });

  test('the mock gateway: a redirect back to the return url finishes; anything else does not', () async {
    // Only the redirect logic: the sheet is exercised by the payment screen tests.
    String? open(String url, String choice) => choice == 'away' ? 'https://elsewhere.test' : '${action.returnUrl}?p=1';
    var done = false;
    hostedNavigation(open(action.redirectUrl, 'approve')!, action, () => done = true);
    expect(done, isTrue);
    done = false;
    hostedNavigation(open(action.redirectUrl, 'away')!, action, () => done = true);
    expect(done, isFalse);
  });

  group('Geidea: an https return url on the API', () {
    const geidea = PaymentAction(
      paymentId: 'pay-2',
      method: PaymentMethodCode.card,
      amount: 12300,
      redirectUrl: 'https://www.ksamerchant.geidea.net/hpp/checkout/?session-1',
      returnUrl: 'https://api.jazla.test/v1/webhooks/payments/geidea/return/o-1',
    );

    test('matches by scheme, host and path; the query Geidea adds is ignored and never read', () {
      final back = '${geidea.returnUrl}?orderId=g-1&responseCode=000&sessionId=session-1';
      expect(isReturnUrl(back, geidea.returnUrl), isTrue);
      expect(isReturnUrl('http://api.jazla.test/v1/webhooks/payments/geidea/return/o-1', geidea.returnUrl), isFalse);
      expect(isReturnUrl('https://evil.test/v1/webhooks/payments/geidea/return/o-1', geidea.returnUrl), isFalse);
      expect(isReturnUrl('https://api.jazla.test/v1/webhooks/payments/geidea/return/o-2', geidea.returnUrl), isFalse);
      expect(isReturnUrl(geidea.redirectUrl, geidea.returnUrl), isFalse);
    });

    test('a POST return seen only as a page start ends the step once, even if both hooks fire', () {
      var done = false;
      var returned = 0;
      // The hosted page's guard: the first hook to see the return ends the step.
      void back() {
        if (done) return;
        done = true;
        returned++;
      }

      final back1 = '${geidea.returnUrl}?responseCode=000';
      expect(hostedPageStarted('https://www.ksamerchant.geidea.net/hpp/3ds', geidea, back), isFalse);
      expect(returned, 0);
      expect(hostedPageStarted(back1, geidea, back), isTrue);
      expect(hostedNavigation(back1, geidea, back), NavigationDecision.prevent);
      expect(hostedPageStarted(back1, geidea, back), isTrue);
      expect(returned, 1);
    });
  });
}
