// Complaints for the admin (CAN-DSH-1), as the generated client types them (CAN-API-1, the Part 1 contract #516).
// Type-only imports: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';

export const COMPLAINT_STATUSES = ['pending', 'resolved', 'rejected'] as const satisfies readonly Schemas['AdminComplaintResponseDto']['status'][];
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];
export type Priority = Schemas['AdminComplaintResponseDto']['priority'];
export const DESTINATIONS = ['card', 'wallet'] as const satisfies readonly NonNullable<Schemas['ResolveComplaintDto']['destination']>[];
export type Destination = (typeof DESTINATIONS)[number];

export type Complaint = Schemas['AdminComplaintResponseDto'];
export type ComplaintPage = Schemas['AdminComplaintPageResponseDto'];
export type ComplaintQuery = { status?: ComplaintStatus; vendorId?: string; from?: string; q?: string; cursor?: string };
export type Resolve = Schemas['ResolveComplaintDto'];
export type Reject = Schemas['RejectComplaintDto'];
export type Assignee = Schemas['ComplaintAssigneeResponseDto'];

export const NOTE_MIN = 3;
export const NOTE_MAX = 1000;

/** Why a resolution cannot be sent, by field; empty when it can. The refund is at most what can still be refunded. */
export function resolveErrors(r: { refundHalalas: number | null; note: string }, refundableHalalas: number) {
  const e: Partial<Record<'refund' | 'note', 'required' | 'range' | 'length'>> = {};
  if (r.refundHalalas === null) e.refund = 'required';
  else if (r.refundHalalas < 0 || r.refundHalalas > refundableHalalas) e.refund = 'range';
  const n = r.note.trim().length;
  if (n < NOTE_MIN || n > NOTE_MAX) e.note = n === 0 ? 'required' : 'length';
  return e;
}
