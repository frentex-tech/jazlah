/** What is booked in one Eid al-Adha slot, in carcasses: by all vendors, and by the vendor with the most. */
export type AdhaSlotBooked = Readonly<{ total: number; maxVendor: number }>;
