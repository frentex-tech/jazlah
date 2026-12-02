import { PushModule } from './push.module';
it('allows the log sink on staging with workers off, but refuses it in production', () => {
  expect(
    PushModule.providerFor({ provider: 'log', deploymentEnv: 'staging' }).name,
  ).toBe('log');
  expect(() =>
    PushModule.providerFor({ provider: 'log', deploymentEnv: 'production' }),
  ).toThrow('unavailable in production');
});
