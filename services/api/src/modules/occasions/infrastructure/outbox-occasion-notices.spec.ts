import { adminOccasionTestKit } from '../application/admin-occasion-test-kit.fake';
import type { OccasionRequest } from '../domain/occasion-request.type';
import { OutboxOccasionNotices } from './outbox-occasion-notices';

function setup() {
  const facts: {
    key: string;
    topic: string;
    payload: Readonly<Record<string, string>>;
  }[] = [];
  const notices = new OutboxOccasionNotices({
    write: (key, topic, payload) => {
      facts.push({ key, topic, payload });
      return Promise.resolve();
    },
  });
  return { facts, notices, kit: adminOccasionTestKit() };
}

const base = (request: OccasionRequest) => ({
  userId: 'customer-1',
  occasionRequestId: request.id,
  number: 'OC-1001',
});

it('writes occasion_quoted keyed by the quote time, with its expiry', async () => {
  const { facts, notices, kit } = setup();
  const request: OccasionRequest = {
    ...(await kit.open(2)),
    quotedAt: new Date('2027-01-04T11:00:00.000Z'),
    quoteExpiresAt: new Date('2027-01-06T11:00:00.000Z'),
  };
  await notices.quoted(request);
  expect(facts).toEqual([
    {
      key: `occasion-quoted:${request.id}:2027-01-04T11:00:00.000Z`,
      topic: 'notifications.transactional',
      payload: {
        ...base(request),
        kind: 'occasion_quoted',
        expiresAt: '2027-01-06T11:00:00.000Z',
      },
    },
  ]);
});

it('writes occasion_rejected once per request, with the reason', async () => {
  const { facts, notices, kit } = setup();
  const request = await kit.open(2);
  await notices.rejected(request, 'لا يتوفر العدد');
  expect(facts).toEqual([
    {
      key: `occasion-rejected:${request.id}`,
      topic: 'notifications.transactional',
      payload: {
        ...base(request),
        kind: 'occasion_rejected',
        reason: 'لا يتوفر العدد',
      },
    },
  ]);
});

it('keys occasion_expired by quoteExpiresAt, so a re-quoted request can expire twice', async () => {
  const { facts, notices, kit } = setup();
  const opened = await kit.open(2);
  const first = {
    ...opened,
    quoteExpiresAt: new Date('2027-01-06T09:00:00.000Z'),
  };
  const second = {
    ...opened,
    quoteExpiresAt: new Date('2027-01-09T09:00:00.000Z'),
  };
  await notices.expired(first);
  await notices.expired(second);
  expect(facts.map((f) => f.key)).toEqual([
    `occasion-expired:${opened.id}:2027-01-06T09:00:00.000Z`,
    `occasion-expired:${opened.id}:2027-01-09T09:00:00.000Z`,
  ]);
  expect(facts[0]).toMatchObject({
    topic: 'notifications.transactional',
    payload: { ...base(opened), kind: 'occasion_expired' },
  });
});
