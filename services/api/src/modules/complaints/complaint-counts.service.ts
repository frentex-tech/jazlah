import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';

/** Complaint counts for other modules (the admin dashboard's attention block). */
@Injectable()
export class ComplaintCountsService {
  constructor(private readonly db: DbContext) {}

  /** Complaints still open (status `pending`), every store's. */
  countOpen(): Promise<number> {
    return this.db.client.complaint.count({ where: { status: 'pending' } });
  }
}
