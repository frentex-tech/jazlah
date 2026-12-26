import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  BUYER,
  chatTestKit,
  LISTING,
  refusal,
  REQUEST,
  SELLER,
  STRANGER,
} from './chat-test-kit.fake';

describe('OpenConversationUseCase', () => {
  it('opens a listing conversation for the buyer with the seller, then returns the same one without the open rules', async () => {
    const kit = chatTestKit();
    const first = await kit.open.execute({
      contextType: 'feed_listing',
      contextId: LISTING,
      initiatorId: BUYER,
    });
    expect(first).toMatchObject({
      myRole: 'buyer',
      counterpart: { userId: SELLER, name: null },
      context: { type: 'feed_listing', id: LISTING, available: true },
      readOnlyReason: null,
    });
    expect(first.conversation).toMatchObject({
      buyerId: BUYER,
      sellerId: SELLER,
    });

    kit.contexts.clear();
    const again = await kit.open.execute({
      contextType: 'feed_listing',
      contextId: LISTING,
      initiatorId: BUYER,
    });
    expect(again.conversation.id).toBe(first.conversation.id);
    expect(kit.opened).toHaveLength(1);
    expect(again.context).toMatchObject({
      status: 'removed',
      available: false,
    });
  });

  it('makes the responding seller the seller of a buy request', async () => {
    const kit = chatTestKit();
    const view = await kit.open.execute({
      contextType: 'feed_buy_request',
      contextId: REQUEST,
      initiatorId: STRANGER,
    });
    expect(view.conversation).toMatchObject({
      buyerId: BUYER,
      sellerId: STRANGER,
    });
    expect(view.myRole).toBe('seller');
    expect(kit.created).toEqual([
      {
        ref: { contextType: 'feed_buy_request', contextId: REQUEST },
        callerId: STRANGER,
      },
    ]);
  });

  it('tells the resolver about a new conversation once: not for the existing one, nor a parallel loser', async () => {
    const kit = chatTestKit();
    const input = {
      contextType: 'feed_buy_request',
      contextId: REQUEST,
      initiatorId: STRANGER,
    } as const;
    await Promise.all([kit.open.execute(input), kit.open.execute(input)]);
    await kit.open.execute(input);
    expect(kit.created).toHaveLength(1);
  });

  it('tells the resolver nothing when the open is refused', async () => {
    const kit = chatTestKit();
    await refusal(
      kit.open.execute({
        contextType: 'feed_listing',
        contextId: LISTING,
        initiatorId: SELLER,
      }),
    );
    expect(kit.created).toEqual([]);
  });

  it('reads the winner of a parallel open', async () => {
    const kit = chatTestKit();
    const [a, b] = await Promise.all([
      kit.open.execute({
        contextType: 'feed_listing',
        contextId: LISTING,
        initiatorId: BUYER,
      }),
      kit.open.execute({
        contextType: 'feed_listing',
        contextId: LISTING,
        initiatorId: BUYER,
      }),
    ]);
    expect(a.conversation.id).toBe(b.conversation.id);
    expect(kit.conversations.rows).toHaveLength(1);
  });

  it('refuses a feed-banned initiator with FEED_BANNED after the flags, opening nothing', async () => {
    const kit = chatTestKit();
    kit.participants.feedBanned.add(BUYER);
    expect(
      await refusal(
        kit.open.execute({
          contextType: 'feed_listing',
          contextId: LISTING,
          initiatorId: BUYER,
        }),
      ),
    ).toMatchObject({ code: ErrorCode.FEED_BANNED });
    expect(kit.conversations.rows).toEqual([]);

    kit.features.chat = false;
    expect(
      await refusal(
        kit.open.execute({
          contextType: 'feed_listing',
          contextId: LISTING,
          initiatorId: BUYER,
        }),
      ),
    ).toMatchObject({ code: ErrorCode.FEATURE_DISABLED });
  });

  it('returns the existing conversation to an initiator banned after it was opened', async () => {
    const kit = chatTestKit();
    const input = {
      contextType: 'feed_listing' as const,
      contextId: LISTING,
      initiatorId: BUYER,
    };
    const first = await kit.open.execute(input);
    kit.participants.feedBanned.add(BUYER);

    expect((await kit.open.execute(input)).conversation.id).toBe(
      first.conversation.id,
    );
    expect(kit.conversations.rows).toHaveLength(1);
  });

  it('checks chat, then feed', async () => {
    const kit = chatTestKit();
    kit.features.feed = false;
    expect(
      await refusal(
        kit.open.execute({
          contextType: 'feed_listing',
          contextId: LISTING,
          initiatorId: BUYER,
        }),
      ),
    ).toMatchObject({
      code: ErrorCode.FEATURE_DISABLED,
      details: { feature: 'feed' },
    });
    kit.features.chat = false;
    expect(
      await refusal(
        kit.open.execute({
          contextType: 'feed_listing',
          contextId: LISTING,
          initiatorId: BUYER,
        }),
      ),
    ).toMatchObject({
      details: { feature: 'chat' },
    });
  });

  it('refuses its own listing (CONVERSATION_SELF) and a blocked pair (USER_BLOCKED with blockedBy)', async () => {
    const kit = chatTestKit();
    expect(
      await refusal(
        kit.open.execute({
          contextType: 'feed_listing',
          contextId: LISTING,
          initiatorId: SELLER,
        }),
      ),
    ).toMatchObject({
      code: ErrorCode.CONVERSATION_SELF,
    });
    await kit.blocks.create(SELLER, BUYER, kit.clock.now());
    expect(
      await refusal(
        kit.open.execute({
          contextType: 'feed_listing',
          contextId: LISTING,
          initiatorId: BUYER,
        }),
      ),
    ).toMatchObject({
      code: ErrorCode.USER_BLOCKED,
      details: { blockedBy: 'them' },
    });
    await kit.blocks.create(BUYER, SELLER, kit.clock.now());
    expect(
      await refusal(
        kit.open.execute({
          contextType: 'feed_listing',
          contextId: LISTING,
          initiatorId: BUYER,
        }),
      ),
    ).toMatchObject({
      details: { blockedBy: 'me' },
    });
    expect(kit.conversations.rows).toEqual([]);
  });

  it("passes the resolver's feed errors through unchanged, and answers NOT_FOUND only without a resolver", async () => {
    const kit = chatTestKit();
    const error = await refusal(
      kit.open.execute({
        contextType: 'feed_listing',
        contextId: SELLER,
        initiatorId: BUYER,
      }),
    );
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({
      code: ErrorCode.CONFLICT,
      details: { feed: 'not found' },
    });

    const without = chatTestKit({ withResolver: false });
    expect(
      await refusal(
        without.open.execute({
          contextType: 'feed_listing',
          contextId: LISTING,
          initiatorId: BUYER,
        }),
      ),
    ).toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
