// TEMP (#168 layout before visits.md/animals.md): delete and use Schemas[...] from the generated client once they merge.
export type TmpBooking = { id: string; startsAt: string; customerName: string; customerPhone: string; visitors: number; status: 'booked' | 'checked_in' | 'completed' | 'cancelled' | 'no_show' };
export type TmpDay = { date: string; closed: boolean; bookings: TmpBooking[] };
