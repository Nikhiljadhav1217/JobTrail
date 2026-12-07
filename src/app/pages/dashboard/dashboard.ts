import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { JobService } from '../../core/services/job.service';
import { Job } from '../../core/models/job.model';

@Component({ selector: 'app-dashboard', imports: [RouterLink], templateUrl: './dashboard.html', styleUrl: './dashboard.scss' })
export class Dashboard {
  private readonly jobService = inject(JobService);
  protected readonly jobs = signal<Job[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly total = computed(() => this.jobs().length);
  protected readonly completed = computed(() => this.jobs().filter(j => j.status === 'completed').length);
  protected readonly inProgress = computed(() => this.jobs().filter(j => j.status === 'in-progress').length);
  protected readonly assigned = computed(() => this.jobs().filter(j => j.status !== 'completed').length);
  protected readonly unassigned = computed(() => 0);
  protected readonly overdue = computed(() => this.jobs().filter(j => j.status !== 'completed' && j.scheduledDate < this.todayKey()).length);
  protected readonly recent = computed(() => this.jobs().slice().sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(0,5));
  protected readonly upcoming = computed(() => this.jobs().filter(j => j.status !== 'completed').slice().sort((a,b) => a.scheduledDate.localeCompare(b.scheduledDate)).slice(0,4));
  protected readonly monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(new Date());
  protected readonly trendPath = 'M 12 82 L 48 72 L 84 75 L 120 55 L 156 61 L 192 40 L 228 47 L 264 27 L 300 34 L 336 12';
  protected readonly completedPath = 'M 12 91 L 48 84 L 84 79 L 120 70 L 156 74 L 192 59 L 228 62 L 264 48 L 300 43 L 336 32';
  protected statusDonut(): string { const total = Math.max(this.total(), 1); const done = this.completed() / total * 100; const active = this.inProgress() / total * 100; return `conic-gradient(#10b981 0 ${done}%, #3478f6 ${done}% ${done + active}%, #f5b629 ${done + active}% 100%)`; }
  constructor() { this.loadJobs(); }
  protected loadJobs(): void {
    this.loading.set(true); this.error.set('');
    this.jobService.list().subscribe({ next: jobs => { this.jobs.set(jobs); this.loading.set(false); }, error: () => { this.error.set('Could not load jobs. Check your connection and retry.'); this.loading.set(false); } });
  }
  protected todayKey(): string { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
  protected statusLabel(status: Job['status']): string { return status === 'in-progress' ? 'In progress' : status === 'completed' ? 'Completed' : 'Assigned'; }
  protected formatDate(value: string): string { return new Intl.DateTimeFormat('en', { month: 'short', day: '2-digit' }).format(new Date(`${value}T12:00:00`)); }
}
