import { ErrorCode } from '@common/errors/error-code.enum';
import { buildStoriesUseCases, POST, refusal } from './stories-use-cases.fake';

describe('GetStoryUseCase', () => {
  it('gives one story with its links; a store gone and no logo leave nulls', async () => {
    const kit = buildStoriesUseCases();
    const { story } = await kit.create.execute(POST);

    expect((await kit.get.execute(story.id)).mediaUrl).toBe(
      'https://cdn.test/photo-1',
    );
    kit.vendors.cards.clear();
    expect((await kit.get.execute(story.id)).vendor).toBeNull();
  });

  it('answers NOT_FOUND for an unknown story', async () => {
    const kit = buildStoriesUseCases();

    expect(await refusal(kit.get.execute('story-9999'))).toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
