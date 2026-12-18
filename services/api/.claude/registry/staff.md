# Registry: Staff

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **StaffModule** — `src/modules/staff/index.ts` — staff accounts, roles, the audit log query (ADM-API-1); contract only until the task lands.
- **ADMIN_PERMISSIONS** — `src/modules/staff/admin-permissions.constants.ts` — every admin permission a role can hold.
