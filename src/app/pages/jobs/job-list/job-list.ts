import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  JOB_STATUSES,
  Job,
  JobStatus,
  NEXT_ACTION_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  nextStatus,
} from '../../../core/models/job.model';
import { JobService } from '../../../core/services/job.service';

type StatusFilter = JobStatus | 'all';

@Component({
  selector: 'app-job-list',
  imports: [RouterLink, DatePipe],
  templateUrl: './job-list.html',
  styleUrl: './job-list.scss',
})
export class JobList implements OnInit {
  private readonly jobService = inject(JobService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statusLabels = STATUS_LABELS;
  protected readonly priorityLabels = PRIORITY_LABELS;
  protected readonly nextActions = NEXT_ACTION_LABELS;
  protected readonly filters: readonly { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    ...JOB_STATUSES,
  ];

  protected readonly jobs = signal<Job[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly query = signal('');
  protected readonly statusFilter = signal<StatusFilter>('all');

  protected readonly counts = computed(() => {
    const all = this.jobs();
    return {
      all: all.length,
      assigned: all.filter((job) => job.status === 'assigned').length,
      'in-progress': all.filter((job) => job.status === 'in-progress').length,
      completed: all.filter((job) => job.status === 'completed').length,
    } satisfies Record<StatusFilter, number>;
  });

  protected readonly visibleJobs = computed(() => {
    const query = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    return this.jobs()
      .filter((job) => status === 'all' || job.status === status)
      .filter(
        (job) =>
          !query ||
          [job.title, job.customer, job.address].some((value) => value.toLowerCase().includes(query)),
      )
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  });

  ngOnInit(): void {
    this.jobService
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (jobs) => {
          this.jobs.set(jobs);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Could not load your jobs. Please try again.');
          this.loading.set(false);
        },
      });
  }

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected advance(job: Job): void {
    const status = nextStatus(job.status);
    if (!status) {
      return;
    }
    this.error.set(null);
    this.jobService
      .updateStatus(job.id, status)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) =>
          this.jobs.update((list) => list.map((item) => (item.id === updated.id ? updated : item))),
        error: () => this.error.set('Could not update the job status. Please try again.'),
      });
  }
}
