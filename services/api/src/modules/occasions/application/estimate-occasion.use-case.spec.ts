import { EstimateOccasionUseCase } from './estimate-occasion.use-case';
import { occasionTestKit } from './occasion-test-kit.fake';

function setUp() {
  const kit = occasionTestKit();
  return {
    ...kit,
    useCase: new EstimateOccasionUseCase(kit.prepare, kit.clock),
  };
}

describe('EstimateOccasionUseCase', () => {
  it('prices Ex A: 302,500 with 39,457 VAT, a 90,750 deposit, quoted at once', async () => {
    const { useCase, command, requests } = setUp();
    const { lines, estimate } = await useCase.execute(command);
    expect(lines).toHaveLength(1);
    expect(estimate.total.halalas).toBe(302_500);
    expect(estimate.vat.halalas).toBe(39_457);
    expect(estimate.deposit.halalas).toBe(90_750);
    expect(estimate.balance.halalas).toBe(211_750);
    expect(estimate.depositPct).toBe(30);
    expect(estimate.reviewReason).toBeNull();
    expect(estimate.breakdown.map((row) => row.kind)).toEqual([
      'line',
      'delivery',
      'vat',
    ]);
    expect(requests.requests).toEqual([]);
  });

  it('says more carcasses than the threshold wait for a quote', async () => {
    const { useCase, command } = setUp();
    const line = { ...command.lines[0], quantity: 6 };
    const { estimate } = await useCase.execute({ ...command, lines: [line] });
    expect(estimate.reviewReason).toBe('carcasses');
  });

  it('answers the same refusals as POST', async () => {
    const { useCase, command } = setUp();
    await expect(
      useCase.execute({ ...command, eventDate: '2027-01-05' }),
    ).rejects.toMatchObject({ code: 'DAY_NOT_AVAILABLE' });
  });

  it('prices Ex A from its lines only: 302,500 with delivery, no day or address needed', async () => {
    const { useCase, command } = setUp();
    const { estimate } = await useCase.execute({
      userId: command.userId,
      typeId: null,
      eventDate: null,
      window: null,
      fulfilment: 'delivery',
      addressId: null,
      notes: null,
      lines: command.lines,
    });
    expect(estimate.total.halalas).toBe(302_500);
    expect(estimate.reviewReason).toBeNull();
  });

  it('counts notes for the review as POST does', async () => {
    const { useCase, command } = setUp();
    const { estimate } = await useCase.execute({
      ...command,
      notes: 'بدون رأس',
    });
    expect(estimate.reviewReason).toBe('notes');
  });
});
