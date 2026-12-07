import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { JOB_PRIORITIES, JOB_STATUSES, JobDraft, JobPriority, JobStatus, todayIso, } from '../../../core/models/job.model';
import { JobService } from '../../../core/services/job.service';
import { AuthService, User } from '../../../core/services/auth.service';

type FieldName = 'title' | 'customer' | 'address' | 'scheduledDate' | 'notes';

/** One form for both creating a job (/jobs/new) and editing one (/jobs/:id/edit). */
@Component({
  selector: 'app-job-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './job-form.html',
  styleUrl: './job-form.scss',
})
export class JobForm implements OnInit {
  /** Present only on the edit route; filled from the :id route param. */
  readonly id = input<string>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly jobService = inject(JobService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly priorities = JOB_PRIORITIES;
  protected readonly statuses = JOB_STATUSES;

  protected readonly isEdit = computed(() => this.id() !== undefined);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly technicians = signal<User[]>([]);

  protected readonly form = this.fb.group({
    title: this.fb.control('', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]),
    customer: this.fb.control('', [Validators.required, Validators.maxLength(80)]),
    address: this.fb.control('', [Validators.required, Validators.maxLength(160)]),
    priority: this.fb.control<JobPriority>('medium', Validators.required),
    status: this.fb.control<JobStatus>('assigned', Validators.required),
    assignedTechnicianId: this.fb.control(''),
    scheduledDate: this.fb.control(todayIso(), Validators.required),
    notes: this.fb.control('', Validators.maxLength(500)),
  });

  ngOnInit(): void {
    this.authService.listTechnicians()
      .then(technicians => this.technicians.set(technicians))
      .catch(error => {
        console.error('Could not load technicians.', error);
        this.error.set('Could not load technicians. Please refresh and try again.');
      });

    const rawId = this.id();
    if (rawId === undefined) {
      return;
    }

    const id = rawId;
    this.loading.set(true);
    this.jobService
      .get(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (job) => {
          this.form.patchValue({
            title: job.title,
            customer: job.customer,
            address: job.address,
            priority: job.priority,
            status: job.status,
            assignedTechnicianId: job.assignedTechnicianId ?? '',
            scheduledDate: job.scheduledDate,
            notes: job.notes,
          });
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Could not load this job.');
          this.loading.set(false);
        },
      });
  }

  /** Returns a message once the user has touched an invalid field, otherwise null. */
  protected errorFor(name: FieldName): string | null {
    const control = this.form.controls[name];
    if (!control.invalid || !(control.touched || control.dirty)) {
      return null;
    }
    if (control.hasError('required')) {
      return 'This field is required.';
    }
    if (control.hasError('minlength')) {
      return `Use at least ${control.getError('minlength').requiredLength} characters.`;
    }
    if (control.hasError('maxlength')) {
      return `Use at most ${control.getError('maxlength').requiredLength} characters.`;
    }
    return 'Please check this value.';
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const formValue = this.form.getRawValue();
    const draft: JobDraft = {
      ...formValue,
      assignedTechnicianId: formValue.assignedTechnicianId || null,
    };
    const rawId = this.id();
    const request$ = rawId === undefined ? this.jobService.create(draft) : this.jobService.update(rawId, draft);

    this.saving.set(true);
    this.error.set(null);
    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (job) => {
        this.saving.set(false);
        void this.router.navigate(['/jobs', job.id]);
      },
      error: () => {
        this.saving.set(false);
        this.error.set('Could not save the job. Please try again.');
      },
    });
  }
}
