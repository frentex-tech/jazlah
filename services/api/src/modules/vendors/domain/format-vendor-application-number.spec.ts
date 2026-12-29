import { formatVendorApplicationNumber } from './format-vendor-application-number';

describe('formatVendorApplicationNumber', () => {
  it('prefixes the number with V-', () => {
    expect(formatVendorApplicationNumber(1042)).toBe('V-1042');
  });
});
