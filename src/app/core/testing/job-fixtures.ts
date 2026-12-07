
import { Job } from '../models/job.model';

/** Builds a valid Job for tests, with any field overridable. */
export function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    id: 'test-job-1',
    title: 'Inspect burner',
    customer: 'ACME Forge',
    address: '1 Main Street',
    priority: 'medium',
    status: 'assigned',
    scheduledDate: '2026-11-02',
    notes: '',
    assignedTechnicianId: null,
    createdBy: 'test-manager-1',
    createdAt: '2026-10-25T10:00:00.000Z',
    ...overrides,
  };
}