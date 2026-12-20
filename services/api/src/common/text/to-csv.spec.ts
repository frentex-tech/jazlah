import { riyadhTime, sarText, toCsv } from './to-csv';

describe('toCsv', () => {
  it('writes a BOM, the header, one CRLF row each', () => {
    expect(toCsv(['a', 'b'], [['1', '2']])).toBe('\uFEFFa,b\r\n1,2\r\n');
  });

  it('quotes commas and quotes, and keeps formulas and phones as text', () => {
    expect(toCsv(['x'], [['=HYPERLINK("y"),1'], ['+966500000001']])).toBe(
      `\uFEFFx\r\n"'=HYPERLINK(""y""),1"\r\n'+966500000001\r\n`,
    );
  });

  it('leaves a negative amount a number', () => {
    expect(toCsv(['x'], [['-7680'], ['-76.80'], ['-1+1'], ['-1.']])).toBe(
      "\uFEFFx\r\n-7680\r\n-76.80\r\n'-1+1\r\n'-1.\r\n",
    );
  });
});

describe('riyadhTime', () => {
  it('is the Riyadh day and minute, past midnight included', () => {
    expect(riyadhTime(new Date('2026-12-01T20:59:00.000Z'))).toBe(
      '2026-12-01 23:59',
    );
    expect(riyadhTime(new Date('2026-12-01T21:00:00.000Z'))).toBe(
      '2026-12-02 00:00',
    );
  });
});

describe('sarText', () => {
  it('is SAR with 2 decimals, signed', () => {
    expect([0, 5, 73_600, -8_750].map(sarText)).toEqual([
      '0.00',
      '0.05',
      '736.00',
      '-87.50',
    ]);
  });
});
