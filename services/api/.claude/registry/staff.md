# Registry: Staff

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **StaffModule** — `src/modules/staff/index.ts` — staff accounts, roles, the audit log query (ADM-API-1); contract only until the task lands; `GET admin/me` already answers owner with every area.
- **ADMIN_PERMISSIONS** — `src/modules/staff/admin-permissions.constants.ts` — the admin dashboard areas a role can allow (`AdminArea` in the document).
