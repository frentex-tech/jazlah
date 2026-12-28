import { renderVendorApplicationSms } from './render-vendor-application-sms';

describe('renderVendorApplicationSms', () => {
  it('points to the email when the application has one', () => {
    expect(renderVendorApplicationSms('V-1042', true)).toBe(
      'جزلة: تم قبول طلبك V-1042. التفاصيل في بريدك.',
    );
  });

  it('points to the dashboard sign-in when it has none', () => {
    expect(renderVendorApplicationSms('V-1042', false)).toBe(
      'جزلة: تم قبول طلبك V-1042. ادخل إلى لوحة التاجر برقم جوالك.',
    );
  });

  it.each([true, false])(
    'stays one Arabic part (under 70 characters) with a long number, email %s',
    (withEmail) => {
      const text = renderVendorApplicationSms('V-9999999', withEmail);
      expect(text.length).toBeLessThan(70);
      expect(text).not.toMatch(/https?:|\.com|\.sa/u);
    },
  );
});
