import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Job, STATUS_LABELS } from '../../core/models/job.model';
import { JobService } from '../../core/services/job.service';

type CustomerStatus = 'active' | 'completed' | 'scheduled';
interface CustomerRow {
  name: string;
  jobs: Job[];
  completedJobs: Job[];
  inProgressJobs: Job[];
  assignedJobs: Job[];
  addresses: string[];
  status: CustomerStatus;
}

@Component({
  selector: 'app-customers',
  imports: [DatePipe, RouterLink],
  templateUrl: './customers.html',
  styleUrl: './customers.scss',
})
export class Customers implements OnInit {
  private readonly jobService = inject(JobService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly searchText = signal('');
  protected readonly statusFilter = signal('all');
  protected readonly selectedName = signal<string | null>(null);
  protected readonly customers = signal<CustomerRow[]>([]);
  protected readonly statusLabels = STATUS_LABELS;

  protected readonly totalCount = computed(() => this.customers().length);
  protected readonly customersWithJobs = computed(() => this.customers().filter(c => c.jobs.length > 0).length);
  protected readonly totalJobs = computed(() => this.customers().reduce((sum, c) => sum + c.jobs.length, 0));
  protected readonly completedJobsCount = computed(() => this.customers().reduce((sum, c) => sum + c.completedJobs.length, 0));
  protected readonly filteredCustomers = computed(() => {
    const term = this.searchText().trim().toLocaleLowerCase();
    return this.customers().filter(customer => {
      const matchesText = !term || [customer.name, ...customer.addresses]
        .some(value => value.toLocaleLowerCase().includes(term));
      const matchesStatus = this.statusFilter() === 'all' || customer.status === this.statusFilter();
      return matchesText && matchesStatus;
    }).sort((a, b) => a.name.localeCompare(b.name));
  });
  protected readonly selectedCustomer = computed(() =>
    this.customers().find(customer => customer.name === this.selectedName()) ?? null
  );

  async ngOnInit(): Promise<void> {
    try {
      const jobs = await firstValueFrom(this.jobService.list());
      const grouped = new Map<string, Job[]>();
      for (const job of jobs ?? []) {
        const name = job.customer?.trim();
        if (!name) continue;
        const key = name.toLocaleLowerCase();
        const current = grouped.get(key) ?? [];
        current.push(job);
        grouped.set(key, current);
      }
      const rows: CustomerRow[] = [...grouped.values()].map(customerJobs => {
        const name = customerJobs[0].customer.trim();
        const completedJobs = customerJobs.filter(job => job.status === 'completed');
        const inProgressJobs = customerJobs.filter(job => job.status === 'in-progress');
        const assignedJobs = customerJobs.filter(job => job.status === 'assigned');
        const addresses = [...new Set(customerJobs.map(job => job.address.trim()).filter(Boolean))];
        const status: CustomerStatus = inProgressJobs.length ? 'active' : assignedJobs.length ? 'scheduled' : 'completed';
        return { name, jobs: customerJobs, completedJobs, inProgressJobs, assignedJobs, addresses, status };
      });
      this.customers.set(rows);
      this.selectedName.set(rows[0]?.name ?? null);
    } catch (error) {
      console.error('Unable to load customers.', error);
      this.error.set('Could not load customer records. Check your manager access and try again.');
    } finally {
      this.loading.set(false);
    }
  }

  protected selectCustomer(name: string): void { this.selectedName.set(name); }
  protected updateSearch(event: Event): void { this.searchText.set((event.target as HTMLInputElement).value); }
  protected updateStatus(event: Event): void { this.statusFilter.set((event.target as HTMLSelectElement).value); }
  protected initials(name: string): string {
    return name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase() || 'C';
  }
  protected statusLabel(status: CustomerStatus): string {
    return status === 'active' ? 'Active' : status === 'scheduled' ? 'Scheduled' : 'Completed';
  }
}
