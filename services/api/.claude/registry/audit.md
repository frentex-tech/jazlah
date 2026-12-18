# Registry: Audit log

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **AuditLogWriter** — `src/infra/audit/audit-log-writer.ts` — writes an `audit_logs` entry inside the caller's transaction; `src/infra/audit/audit.module.ts`, `src/infra/audit/audit-entry.type.ts`, `src/infra/audit/audit-metadata.type.ts`, `src/infra/audit/audit-snapshot.type.ts` (before and after).
- **InMemoryAuditLog** — `src/infra/audit/in-memory-audit-log.fake.ts` — AuditLogWriter in memory for use case unit tests (excluded from the build).
