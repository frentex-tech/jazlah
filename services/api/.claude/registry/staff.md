# Registry: Staff

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **StaffModule** — `src/modules/staff/index.ts` — staff accounts, roles, the audit log query (ADM-API-1), behind the `staffRoles` flag; binds and exports `ADMIN_ACCESS_READER` (`StaffMembersService.accessOf`; an admin with no staff row is an owner).
- **StaffMembersService** — `src/modules/staff/staff-members.service.ts` — exported; `namesOf` (staff name, else phone: complaints and the audit log); `activeHolding` (active staff with an area: the complaint assignees); staff list, add (grants admin access), change role or deactivate (turns admin access off); last-owner rule `src/modules/staff/removes-an-owner.ts`.
- **StaffRolesService** — `src/modules/staff/staff-roles.service.ts` — roles (owner first, locked), add and change; `src/modules/staff/staff-role.type.ts`, `src/modules/staff/to-staff-role.ts`.
- **AuditLogService** — `src/modules/staff/audit-log.service.ts` — the only reader of `audit_logs`: filtered list, one entry with its snapshots labelled by `src/modules/staff/audit-field-labels.constants.ts` (add a label for each snapshot key you write); binds the orders module's `ORDER_AUDIT_TRAIL` (`entriesOf`: one order's entries with an action, for its timeline).
- **STAFF_AUDIT** — `src/modules/staff/staff-audit-actions.constants.ts` — the staff module's audit actions; `src/modules/staff/staff-actor.type.ts`, `src/modules/staff/to-staff-actor.ts` (actor and address).
