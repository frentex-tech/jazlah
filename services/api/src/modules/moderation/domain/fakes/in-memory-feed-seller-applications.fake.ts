import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { AdminSellerApplication } from '../admin-seller-application.type';
import type { FeedSellerApplications } from '../ports/feed-seller-applications.port';
import type { SellerApplicationFilter } from '../seller-application-filter.type';
import type { SellerApplicationForDecision } from '../seller-application-for-decision.type';
import type { SellerApplicationStatus } from '../seller-application-status.type';
import type { SellerRejectionReason } from '../seller-rejection-reason.type';

/** FeedSellerApplications in memory (unit tests only): `add` stores a pending one; `list` honours `status` only, newest first. */
export class InMemoryFeedSellerApplications implements FeedSellerApplications {
  applications: AdminSellerApplication[] = [];
  locks: string[] = [];

  add(id: string, userId: string, createdAt: Date): AdminSellerApplication {
    const application: AdminSellerApplication = {
      id,
      status: 'pending',
      applicant: {
        id: userId,
        name: 'سلطان القحطاني',
        phone: '+966500000001',
        isFeedSeller: false,
        feedBanned: false,
      },
      businessName: 'مؤسسة الواحة للأعلاف',
      crNumber: '1010123456',
      city: 'الخرج',
      types: [],
      notes: null,
      document: null,
      createdAt,
      decidedAt: null,
      decidedBy: null,
      rejectionReasonCode: null,
      rejectionNote: null,
    };
    this.applications.push(application);
    return application;
  }

  list(
    filter: SellerApplicationFilter,
    page: PageRequest,
  ): Promise<Page<AdminSellerApplication>> {
    return Promise.resolve(
      keysetPage(
        this.applications.filter(
          (a) => filter.status === undefined || a.status === filter.status,
        ),
        page,
      ),
    );
  }

  find(id: string): Promise<AdminSellerApplication | null> {
    return Promise.resolve(this.applications.find((a) => a.id === id) ?? null);
  }

  counts(): Promise<Record<SellerApplicationStatus, number>> {
    const counts = { pending: 0, approved: 0, rejected: 0 };
    for (const a of this.applications) counts[a.status] += 1;
    return Promise.resolve(counts);
  }

  async lockForWrite(id: string): Promise<SellerApplicationForDecision | null> {
    this.locks.push(id);
    const found = await this.find(id);
    return found === null
      ? null
      : {
          id,
          userId: found.applicant.id,
          status: found.status,
          applicantName: found.applicant.name,
        };
  }

  approve(id: string, decision: { actorId: string; at: Date }): Promise<void> {
    this.put(id, (a) => ({
      ...a,
      status: 'approved',
      applicant: { ...a.applicant, isFeedSeller: true },
      decidedAt: decision.at,
      decidedBy: { id: decision.actorId, name: null },
    }));
    return Promise.resolve();
  }

  reject(
    id: string,
    decision: {
      reasonCode: SellerRejectionReason;
      note: string | null;
      actorId: string;
      at: Date;
    },
  ): Promise<void> {
    this.put(id, (a) => ({
      ...a,
      status: 'rejected',
      decidedAt: decision.at,
      decidedBy: { id: decision.actorId, name: null },
      rejectionReasonCode: decision.reasonCode,
      rejectionNote: decision.note,
    }));
    return Promise.resolve();
  }

  private put(
    id: string,
    change: (a: AdminSellerApplication) => AdminSellerApplication,
  ): void {
    this.applications = this.applications.map((a) =>
      a.id === id ? change(a) : a,
    );
  }
}
