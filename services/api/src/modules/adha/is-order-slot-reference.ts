/** Whether a CONFLICT's details name the foreign key from an order to its Adha slot. */
export function isOrderSlotReference(details: unknown): boolean {
  return (
    typeof details === 'object' &&
    details !== null &&
    'constraint' in details &&
    details.constraint === 'orders_adha_slot_id_fkey'
  );
}
