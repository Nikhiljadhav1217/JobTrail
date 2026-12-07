
export type JobStatus = 'assigned' | 'in-progress' | 'completed';
export type JobPriority = 'low' | 'medium' | 'high';

export interface Job {
  /** Firestore document ID. */
  id: string;
  title: string;
  customer: string;
  address: string;
  priority: JobPriority;
  status: JobStatus;
  /** Local calendar date formatted as yyyy-mm-dd. */
  scheduledDate: string;
  notes: string;
  /** Firebase UID of the assigned technician, or null. */
  assignedTechnicianId: string | null;
  /** Firebase UID of the manager who created the job. */
  createdBy: string;
  /** ISO timestamp. */
  createdAt: string;
}

export type JobDraft = Omit<Job, 'id' | 'createdAt' | 'createdBy'>;

export const STATUS_LABELS: Record<JobStatus, string> = {
  assigned: 'Assigned',
  'in-progress': 'In progress',
  completed: 'Completed',
};

export const PRIORITY_LABELS: Record<JobPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export const JOB_STATUSES: readonly {
  value: JobStatus;
  label: string;
}[] = [
  { value: 'assigned', label: 'Assigned' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
];

export const JOB_PRIORITIES: readonly {
  value: JobPriority;
  label: string;
}[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const NEXT_ACTION_LABELS: Partial<Record<JobStatus, string>> = {
  assigned: 'Start job',
  'in-progress': 'Mark completed',
};

export function nextStatus(status: JobStatus): JobStatus | null {
  if (status === 'assigned') return 'in-progress';
  if (status === 'in-progress') return 'completed';
  return null;
}

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}