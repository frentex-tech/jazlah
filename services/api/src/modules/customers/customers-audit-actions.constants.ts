/** The audit actions of the customers module (AuditLogWriter): an admin blocking or unblocking a customer. */
export const CUSTOMERS_AUDIT = {
  blocked: { action: 'customers.customer.blocked', entity: 'customer' },
  unblocked: { action: 'customers.customer.unblocked', entity: 'customer' },
} as const;
