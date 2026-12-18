// Complaints for the admin (CAN-DSH-1). shortcut: the shapes follow the contract agreed with the manager on 2026-12-18
// (list with filters and cursor, detail, resolve, reject, assign, priority) until JAZ-API-1 declares it in openapi.json;
// then replace these with `Schemas[...]` and keep the names. Plain TS: the unit tests run under plain node.

export const COMPLAINT_STATUSES = ['open', 'resolved', 'rejected'] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];
export const PRIORITIES = ['normal', 'urgent'] as const;
export type Priority = (typeof PRIORITIES)[number];
export const DESTINATIONS = ['card', 'wallet'] as const;
export type Destination = (typeof DESTINATIONS)[number];

type Name = { ar: string; en: string };
export type ComplaintSummary = {
  id: string;
  number: string; // «C-3021»
  status: ComplaintStatus;
  priority: Priority;
  reason: string; // in the customer's words, as sent
  createdAt: string;
  customer: { id: string; name: string | null };
  order: { id: string; number: string };
  vendor: { id: string; name: Name };
};
export type Complaint = ComplaintSummary & {
  body: string;
  photos: { id: string; url: string }[];
  order: { id: string; number: string; totalHalalas: number; paymentMethod: string };
  assignee: { id: string; name: string } | null;
  resolution: {
    kind: 'resolved' | 'rejected';
    refundHalalas: number; // 0 for a reply without refund, and for a rejection
    destination: Destination | null;
    note: string; // the reply the customer sees
    by: { id: string; name: string };
    at: string;
  } | null;
};
export type ComplaintPage = { items: ComplaintSummary[]; nextCursor: string | null };
export type ComplaintQuery = { status?: ComplaintStatus; vendorId?: string; from?: string; q?: string; cursor?: string };
export type Resolve = { refundHalalas: number; destination?: Destination; note: string };
export type Reject = { note: string };
export type Assignee = { id: string; name: string };

export const NOTE_MIN = 3;
export const NOTE_MAX = 1000;

/** Why a resolution cannot be sent, by field; empty when it can. The refund is at most what the order cost. */
export function resolveErrors(r: { refundHalalas: number | null; note: string }, totalHalalas: number) {
  const e: Partial<Record<'refund' | 'note', 'required' | 'range' | 'length'>> = {};
  if (r.refundHalalas === null) e.refund = 'required';
  else if (r.refundHalalas < 0 || r.refundHalalas > totalHalalas) e.refund = 'range';
  const n = r.note.trim().length;
  if (n < NOTE_MIN || n > NOTE_MAX) e.note = n === 0 ? 'required' : 'length';
  return e;
}
