import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import {
  Job,
  NEXT_ACTION_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  nextStatus,
} from '../../../core/models/job.model';
import { JobService } from '../../../core/services/job.service';

@Component({
  selector: 'app-job-detail',
  imports: [RouterLink, DatePipe],
  templateUrl: './job-detail.html',
  styleUrl: './job-detail.scss',
})
export class JobDetail implements OnInit {
  /** Filled from the :id route param by withComponentInputBinding(). */
  readonly id = input.required<string>();

  private readonly jobService = inject(JobService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statusLabels = STATUS_LABELS;
  protected readonly priorityLabels = PRIORITY_LABELS;
  protected readonly nextActions = NEXT_ACTION_LABELS;

  protected readonly job = signal<Job | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly confirmingDelete = signal(false);

  ngOnInit(): void {
    const id = this.id();
    this.jobService.get(id).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (job) => {
          this.job.set(job);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('We could not find that job.');
          this.loading.set(false);
        },
      });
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
        next: (updated) => this.job.set(updated),
        error: () => this.error.set('Could not update the job status. Please try again.'),
      });
  }

  protected remove(job: Job): void {
    this.error.set(null);
    this.jobService
      .remove(job.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          void this.router.navigate(['/jobs']);
        },
        error: () => {
          this.confirmingDelete.set(false);
          this.error.set('Could not delete the job. Please try again.');
        },
      });
  }
}
