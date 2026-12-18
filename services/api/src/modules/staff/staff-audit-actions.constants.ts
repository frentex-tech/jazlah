/** What the staff module writes to the audit log (`action`, with `entity`); the entity id is the role's, or the staff member's user id. */
export const STAFF_AUDIT = {
  roleAdded: { action: 'staff.role.added', entity: 'staff_role' },
  roleChanged: { action: 'staff.role.changed', entity: 'staff_role' },
  memberAdded: { action: 'staff.member.added', entity: 'staff_member' },
  memberChanged: { action: 'staff.member.changed', entity: 'staff_member' },
} as const;
