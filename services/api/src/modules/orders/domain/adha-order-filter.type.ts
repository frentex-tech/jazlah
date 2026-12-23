/** Which Eid al-Adha orders to read (ADH-API-1 #131): those on these slots, of one vendor or all. */
export type AdhaOrderFilter = Readonly<{
  slotIds: readonly string[];
  /** Only this vendor's; all vendors' when absent. */
  vendorId?: string | undefined;
}>;
