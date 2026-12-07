import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Job, JobStatus, STATUS_LABELS, toIsoDate } from '../../core/models/job.model';
import { JobService } from '../../core/services/job.service';

type CalendarView = 'month' | 'week' | 'day';
interface CalendarCell { date: Date; iso: string; inMonth: boolean; jobs: Job[]; }

@Component({
  selector: 'app-calendar',
  imports: [DatePipe, RouterLink],
  templateUrl: './calendar.html',
  styleUrl: './calendar.scss',
})
export class Calendar implements OnInit {
  private readonly jobsService = inject(JobService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly jobs = signal<Job[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly selectedDate = signal(new Date());
  protected readonly view = signal<CalendarView>('month');
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  protected readonly monthTitle = computed(() => this.selectedDate().toLocaleDateString(undefined, { month: 'long', year: 'numeric' }));
  protected readonly cells = computed<CalendarCell[]>(() => {
    const selected = this.selectedDate();
    const first = new Date(selected.getFullYear(), selected.getMonth(), 1);
    const start = new Date(first);
    start.setDate(first.getDate() - first.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      const iso = toIsoDate(date);
      return { date, iso, inMonth: date.getMonth() === selected.getMonth(), jobs: this.jobsForDate(iso) };
    });
  });
  protected readonly weekCells = computed(() => {
    const date = new Date(this.selectedDate());
    date.setDate(date.getDate() - date.getDay());
    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(date);
      day.setDate(date.getDate() + index);
      const iso = toIsoDate(day);
      return { date: day, iso, inMonth: true, jobs: this.jobsForDate(iso) };
    });
  });
  protected readonly selectedJobs = computed(() => this.jobsForDate(toIsoDate(this.selectedDate())));

  ngOnInit(): void {
    this.jobsService.list().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (jobs) => { this.jobs.set(jobs); this.loading.set(false); },
      error: () => { this.error.set('Could not load scheduled jobs. Please try again.'); this.loading.set(false); },
    });
  }

  protected move(amount: number): void {
    const next = new Date(this.selectedDate());
    if (this.view() === 'day') next.setDate(next.getDate() + amount);
    else if (this.view() === 'week') next.setDate(next.getDate() + amount * 7);
    else next.setMonth(next.getMonth() + amount, 1);
    this.selectedDate.set(next);
  }
  protected goToday(): void { this.selectedDate.set(new Date()); }
  protected selectDate(date: Date): void { this.selectedDate.set(new Date(date)); }
  protected setView(view: CalendarView): void { this.view.set(view); }
  protected trackJobStatus(status: JobStatus): string { return status; }

  private jobsForDate(iso: string): Job[] {
    return this.jobs().filter((job) => job.scheduledDate === iso)
      .sort((a, b) => a.title.localeCompare(b.title));
  }
}
