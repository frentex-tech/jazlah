// The test-only entry of the mail integration: its fake. Imported only from tests
// (`*.spec.ts`, `test/`), lint rule R22; production code uses index.ts.
export { FakeMailProvider } from './providers/fake.provider';
