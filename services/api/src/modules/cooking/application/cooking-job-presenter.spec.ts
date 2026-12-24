import { buildCookingKit } from './cooking-test-kit.fake';

describe('CookingJobPresenter', () => {
  it('names the occasion type of an occasion order’s job, null for others, for admin and kitchen', async () => {
    const { jobs, present, occasionTypes } = buildCookingKit();
    const k1 = { id: 'k1', name: { ar: 'م', en: 'K' } };
    const occasion = jobs.seed({
      id: 'job-1',
      orderId: 'order-1',
      kitchen: k1,
    });
    const plain = jobs.seed({ id: 'job-2', orderId: 'order-2', kitchen: k1 });
    occasionTypes.set('order-1', { ar: 'عقيقة', en: 'Aqiqah' });

    const admin = await present.admin([occasion, plain]);
    const kitchen = await present.kitchen([occasion, plain]);

    for (const views of [admin, kitchen]) {
      expect(views.map((view) => view.occasionTypeName)).toEqual([
        { ar: 'عقيقة', en: 'Aqiqah' },
        null,
      ]);
    }
  });
});
