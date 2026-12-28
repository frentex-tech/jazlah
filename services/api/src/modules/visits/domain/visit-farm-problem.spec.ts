import { visitFarmProblem } from './visit-farm-problem';

const farm = { latitude: 24.7, longitude: 46.6, address: null };

it('needs at least one language when instructions are set', () => {
  expect(
    visitFarmProblem({ ...farm, instructions: { ar: null, en: null } }),
  ).toBe('atLeastOneLanguage');
  expect(
    visitFarmProblem({ ...farm, instructions: { ar: 'البوابة', en: null } }),
  ).toBeNull();
  expect(visitFarmProblem({ ...farm, instructions: null })).toBeNull();
  expect(visitFarmProblem(farm)).toBeNull();
  expect(visitFarmProblem(null)).toBeNull();
  expect(visitFarmProblem(undefined)).toBeNull();
});
