
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal, } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Job, JobStatus, NEXT_ACTION_LABELS, PRIORITY_LABELS, STATUS_LABELS, nextStatus, } from '../../core/models/job.model';
import { AuthService } from '../../core/services/auth.service';
import { JobService } from '../../core/services/job.service';

@Component({
  selector: 'app-my-work',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './my-work.html',
  styleUrl: './my-work.scss',
})
export class MyWork implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly jobService = inject(JobService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly jobs = signal<Job[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busyJobId = signal<string | null>(null);

  protected readonly statusLabels = STATUS_LABELS;
  protected readonly priorityLabels = PRIORITY_LABELS;
  protected readonly nextActions = NEXT_ACTION_LABELS;

  ngOnInit(): void {
    const technician = this.auth.user();

    if (!technician || technician.role !== 'technician') {
      this.error.set('Please sign in with a technician account.');
      this.loading.set(false);
      return;
    }

    this.jobService
      .listAssignedTo(technician.uid)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: jobs => {
          this.jobs.set(
            jobs.sort((a, b) =>
              a.scheduledDate.localeCompare(b.scheduledDate)
            )
          );
          this.loading.set(false);
        },
        error: err => {
          console.error('Could not load assigned jobs.', err);
          this.error.set(
            'Could not load your assigned jobs. Please refresh and try again.'
          );
          this.loading.set(false);
        },
      });
  }

  protected advance(job: Job): void {
    const status: JobStatus | null = nextStatus(job.status);

    if (!status || this.busyJobId() !== null) {
      return;
    }

    this.busyJobId.set(job.id);
    this.error.set(null);

    this.jobService
      .updateStatus(job.id, status)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updatedJob => {
          this.jobs.update(current =>
            current.map(item =>
              item.id === updatedJob.id ? updatedJob : item
            )
          );
          this.busyJobId.set(null);
        },
        error: err => {
          console.error('Could not update job status.', err);
          this.error.set(
            'Could not update the job status. Please try again.'
          );
          this.busyJobId.set(null);
        },
      });
  }
}