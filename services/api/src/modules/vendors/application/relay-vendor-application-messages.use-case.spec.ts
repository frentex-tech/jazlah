import { RelayVendorApplicationMessagesUseCase } from './relay-vendor-application-messages.use-case';
import {
  buildVendorsUseCases,
  type VendorsKit,
} from './vendors-use-cases.fake';
import { ADMIN, applicationInput, submitted } from './vendors-test-data.fake';

type Row = { id: string; payload: unknown };

/** A valid application input with no contact email. */
function withoutEmail(kit: VendorsKit) {
  const input = applicationInput(kit);
  return { ...input, details: { ...input.details, contactEmail: null } };
}

/** The relay over the kit's outbox entries (ids `row-1`, …) and a recording queue. */
function relayOf(kit: VendorsKit, failAdd = false) {
  const completed: string[] = [];
  const added: { name: string; data: unknown; jobId: unknown }[] = [];
  const rows = (): Row[] =>
    kit.outbox.rows
      .map((row, index) => ({ id: `row-${index + 1}`, payload: row.payload }))
      .filter((row) => !completed.includes(row.id));
  const relay = new RelayVendorApplicationMessagesUseCase(
    {
      pending: (topic: string) =>
        Promise.resolve(
          topic === 'vendors.application-messages' ? rows() : [],
        ) as never,
      complete: (id: string) => {
        completed.push(id);
        return Promise.resolve();
      },
    },
    kit.applications,
    {
      add: (name: string, data: unknown, options?: { jobId?: string }) => {
        if (failAdd) return Promise.reject(new Error('redis down')) as never;
        added.push({ name, data, jobId: options?.jobId });
        return Promise.resolve({}) as never;
      },
    },
  );
  return { relay, completed, added };
}

describe('RelayVendorApplicationMessagesUseCase', () => {
  it('adds a mail job for each entry of an application with an email, and an sms job for the approval', async () => {
    const kit = buildVendorsUseCases();
    const application = await submitted(kit);
    await kit.approveApplication.execute({
      applicationId: application.id,
      reviewerId: ADMIN,
      commissionBasisPoints: 1250,
    });
    const { relay, completed, added } = relayOf(kit);

    await relay.execute();

    expect(added).toEqual([
      {
        name: 'mail',
        data: { outboxId: 'row-1' },
        jobId: 'vendor-application-message.row-1.mail',
      },
      {
        name: 'mail',
        data: { outboxId: 'row-2' },
        jobId: 'vendor-application-message.row-2.mail',
      },
      {
        name: 'sms',
        data: { outboxId: 'row-2' },
        jobId: 'vendor-application-message.row-2.sms',
      },
    ]);
    expect(completed).toEqual(['row-1', 'row-2']);
  });

  it('adds no mail job without a contact email, but still the approval sms', async () => {
    const kit = buildVendorsUseCases();
    const application = await kit.submitApplication.execute(withoutEmail(kit));
    await kit.rejectApplication.execute({
      applicationId: application.id,
      reviewerId: ADMIN,
      reason: 'السجل منتهي',
    });
    const again = await kit.submitApplication.execute(withoutEmail(kit));
    await kit.approveApplication.execute({
      applicationId: again.id,
      reviewerId: ADMIN,
      commissionBasisPoints: 1250,
    });
    const { relay, completed, added } = relayOf(kit);

    await relay.execute();

    expect(added.map(({ name, jobId }) => [name, jobId])).toEqual([
      ['sms', 'vendor-application-message.row-4.sms'],
    ]);
    expect(completed).toEqual(['row-1', 'row-2', 'row-3', 'row-4']);
  });

  it('completes a malformed entry and one of an erased application with no job, and relays nothing twice', async () => {
    const kit = buildVendorsUseCases();
    kit.outbox.rows = [
      { sourceKey: 'a', topic: 'vendors.application-messages', payload: {} },
      {
        sourceKey: 'b',
        topic: 'vendors.application-messages',
        payload: {
          applicationId: '00000000-0000-4000-8000-0000000000ff',
          kind: 'approved',
          commissionBasisPoints: '1250',
        },
      },
    ];
    const { relay, completed, added } = relayOf(kit);

    await relay.execute();
    await relay.execute();

    expect(added).toEqual([]);
    expect(completed).toEqual(['row-1', 'row-2']);
  });

  it('leaves an entry pending when the queue refuses its job, so nothing is lost', async () => {
    const kit = buildVendorsUseCases();
    await submitted(kit);
    const { relay, completed } = relayOf(kit, true);

    await expect(relay.execute()).rejects.toThrow('redis down');

    expect(completed).toEqual([]);
  });
});
