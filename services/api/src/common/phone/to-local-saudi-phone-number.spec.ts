import { toLocalSaudiPhoneNumber } from './to-local-saudi-phone-number';

describe('toLocalSaudiPhoneNumber', () => {
  it.each([
    ['+966586097032', '0586097032'],
    ['966586097032', '0586097032'],
    ['0586097032', '0586097032'],
    ['+966112345678', '0112345678'],
  ])('writes a Saudi number %p locally as %p', (input, local) => {
    expect(toLocalSaudiPhoneNumber(input)).toBe(local);
  });

  it('leaves any other value unchanged', () => {
    expect(toLocalSaudiPhoneNumber('+971501234567')).toBe('+971501234567');
    expect(toLocalSaudiPhoneNumber('')).toBe('');
  });
});
