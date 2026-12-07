import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Job, STATUS_LABELS } from '../../core/models/job.model';
import { AuthService, User } from '../../core/services/auth.service';
import { JobService } from '../../core/services/job.service';

type TechnicianStatus = 'on-job' | 'available';
interface TechnicianRow extends User {
  jobs: Job[];
  activeJobs: Job[];
  status: TechnicianStatus;
}

@Component({
  selector: 'app-technicians',
  imports: [DatePipe, RouterLink],
  templateUrl: './technicians.html',
  styleUrl: './technicians.scss',
})
export class Technicians implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly jobService = inject(JobService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly searchText = signal('');
  protected readonly statusFilter = signal('all');
  protected readonly selectedId = signal<string | null>(null);
  protected readonly technicians = signal<TechnicianRow[]>([]);
  protected readonly statusLabels = STATUS_LABELS;

  protected readonly totalCount = computed(() => this.technicians().length);
  protected readonly onJobCount = computed(() => this.technicians().filter(t => t.status === 'on-job').length);
  protected readonly availableCount = computed(() => this.technicians().filter(t => t.status === 'available').length);
  protected readonly activeJobCount = computed(() => this.technicians().reduce((sum, t) => sum + t.activeJobs.length, 0));
  protected readonly filteredTechnicians = computed(() => {
    const term = this.searchText().trim().toLocaleLowerCase();
    return this.technicians().filter(tech => {
      const matchesText = !term || [tech.name, tech.email, tech.uid]
        .some(value => value.toLocaleLowerCase().includes(term));
      const matchesStatus = this.statusFilter() === 'all' || tech.status === this.statusFilter();
      return matchesText && matchesStatus;
    }).sort((a, b) => a.name.localeCompare(b.name));
  });
  protected readonly selectedTechnician = computed(() =>
    this.technicians().find(tech => tech.uid === this.selectedId()) ?? null
  );

  async ngOnInit(): Promise<void> {
    try {
      const [users, jobs] = await Promise.all([
        this.auth.listTechnicians(),
        firstValueFrom(this.jobService.list()),
      ]);
      const rows = users.map(user => {
        const assigned = (jobs ?? []).filter(job => job.assignedTechnicianId === user.uid);
        const activeJobs = assigned.filter(job => job.status === 'in-progress');
        return { ...user, jobs: assigned, activeJobs, status: activeJobs.length ? 'on-job' as const : 'available' as const };
      });
      this.technicians.set(rows);
      this.selectedId.set(rows[0]?.uid ?? null);
    } catch (error) {
      console.error('Unable to load technicians.', error);
      this.error.set('Could not load technicians. Check your manager access and try again.');
    } finally {
      this.loading.set(false);
    }
  }

  protected selectTechnician(uid: string): void { this.selectedId.set(uid); }
  protected updateSearch(event: Event): void { this.searchText.set((event.target as HTMLInputElement).value); }
  protected updateStatus(event: Event): void { this.statusFilter.set((event.target as HTMLSelectElement).value); }
  protected initials(name: string): string {
    return name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase() || 'T';
  }
  protected jobCountLabel(count: number): string { return `${count} ${count === 1 ? 'job' : 'jobs'}`; }
}
