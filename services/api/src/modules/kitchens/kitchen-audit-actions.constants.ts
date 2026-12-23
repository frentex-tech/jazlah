/** The audit actions of the kitchens module (AuditLogWriter): admins' changes to kitchens and their users. */
export const KITCHENS_AUDIT = {
  kitchenCreated: { action: 'kitchens.kitchen.created', entity: 'kitchen' },
  kitchenUpdated: { action: 'kitchens.kitchen.updated', entity: 'kitchen' },
  kitchenPaused: { action: 'kitchens.kitchen.paused', entity: 'kitchen' },
  kitchenResumed: { action: 'kitchens.kitchen.resumed', entity: 'kitchen' },
  userAdded: { action: 'kitchens.user.added', entity: 'kitchen_user' },
  userDeactivated: {
    action: 'kitchens.user.deactivated',
    entity: 'kitchen_user',
  },
  userReactivated: {
    action: 'kitchens.user.reactivated',
    entity: 'kitchen_user',
  },
} as const;
