import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SaudiPhoneNumber } from './saudi-phone-number.decorator';

class ContactDto {
  @SaudiPhoneNumber()
  phone!: string;
}

class SupportDto {
  @SaudiPhoneNumber({ unified: true })
  phone!: string;
}

async function check(phone: unknown) {
  const dto = plainToInstance(ContactDto, { phone });
  return { dto, errors: await validate(dto) };
}

describe('SaudiPhoneNumber', () => {
  it.each([
    ['0512345678', '+966512345678'],
    ['٠٥١٢٣٤٥٦٧٨', '+966512345678'],
    ['011 234 5678', '+966112345678'],
    ['+966 12 345 6789', '+966123456789'],
  ])('accepts %s and leaves it in E.164', async (input, e164) => {
    const { dto, errors } = await check(input);

    expect(errors).toEqual([]);
    expect(dto.phone).toBe(e164);
  });

  it.each([
    ['an unknown area code', '0152345678'],
    ['another country', '+971501234567'],
    ['a number', 512345678],
    ['nothing', undefined],
  ])('refuses %s with the constraint isSaudiPhoneNumber', async (_l, input) => {
    const { errors } = await check(input);

    expect(errors).toHaveLength(1);
    expect(errors[0]?.constraints).toHaveProperty('isSaudiPhoneNumber');
  });

  it('takes a unified number only when asked, as its 9 digits', async () => {
    const support = plainToInstance(SupportDto, { phone: '٩٢٠ ٠٠٠ ١٢٣' });
    expect(await validate(support)).toEqual([]);
    expect(support.phone).toBe('920000123');
    expect(
      await validate(plainToInstance(SupportDto, { phone: '0112345678' })),
    ).toEqual([]);
    expect((await check('920000123')).errors).toHaveLength(1);
  });

  it('takes a toll-free number only when asked, as its 10 digits', async () => {
    const support = plainToInstance(SupportDto, { phone: '٨٠٠ ١٢٤ ٤٤٤٤' });
    expect(await validate(support)).toEqual([]);
    expect(support.phone).toBe('8001244444');
    for (const phone of ['800124444', '80012444444']) {
      expect(
        await validate(plainToInstance(SupportDto, { phone })),
      ).not.toEqual([]);
    }
    expect((await check('8001244444')).errors).toHaveLength(1);
  });
});
