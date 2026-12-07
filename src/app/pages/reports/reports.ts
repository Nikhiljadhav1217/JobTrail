import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { Job, JobPriority, STATUS_LABELS, PRIORITY_LABELS } from '../../core/models/job.model';
import { AuthService, User } from '../../core/services/auth.service';
import { JobService } from '../../core/services/job.service';
type Tab = 'technicians' | 'customers' | 'schedule' | 'priority' | 'jobs';
import * as XLSX from 'xlsx';

@Component({ selector: 'app-reports', imports: [DatePipe, DecimalPipe, PercentPipe], templateUrl: './reports.html', styleUrl: './reports.scss' })
export class Reports implements OnInit {
    private auth = inject(AuthService); 
    private jobService = inject(JobService);
    protected loading = signal(true); 
    protected error = signal(''); 
    protected jobs = signal<Job[]>([]); 
    protected technicians = signal<User[]>([]);
    protected fromDate = signal(''); 
    protected toDate = signal(''); 
    protected technicianFilter = signal('all'); 
    protected customerFilter = signal('all'); 
    protected statusFilter = signal('all'); 
    protected priorityFilter = signal('all'); 
    protected activeTab = signal<Tab>('technicians');
    protected statusLabels = STATUS_LABELS; 
    protected priorityLabels = PRIORITY_LABELS;
    protected customers = computed(() => [...new Set(this.jobs().map(j => j.customer).filter(Boolean))].sort());
    protected filteredJobs = computed(() => this.jobs().filter(j => (!this.fromDate() || j.scheduledDate >= this.fromDate()) && (!this.toDate() || j.scheduledDate <= this.toDate()) && (this.technicianFilter() === 'all' || j.assignedTechnicianId === this.technicianFilter()) && (this.customerFilter() === 'all' || j.customer === this.customerFilter()) && (this.statusFilter() === 'all' || j.status === this.statusFilter()) && (this.priorityFilter() === 'all' || j.priority === this.priorityFilter())));
    protected completed = computed(() => this.filteredJobs().filter(j => j.status === 'completed').length);
    protected overdue = computed(() => this.filteredJobs().filter(j => j.status !== 'completed' && !!j.scheduledDate && j.scheduledDate < this.today()).length);
    protected completionRate = computed(() => this.filteredJobs().length ? this.completed() / this.filteredJobs().length : 0);
    protected avgJobsPerTech = computed(() => { const count = this.techRows().filter(t => t.assigned > 0).length; return count ? this.filteredJobs().length / count : 0; });
    protected techRows = computed(() => this.technicians().map(t => { const js = this.filteredJobs().filter(j => j.assignedTechnicianId === t.uid); const done = js.filter(j => j.status === 'completed').length; return { uid: t.uid, name: t.name, assigned: js.length, completed: done, inProgress: js.filter(j => j.status === 'in-progress').length, overdue: js.filter(j => j.status !== 'completed' && j.scheduledDate && j.scheduledDate < this.today()).length, rate: js.length ? done / js.length : 0 }; }).sort((a, b) => b.assigned - a.assigned));
    protected customerRows = computed(() => this.customers().map(name => { const js = this.filteredJobs().filter(j => j.customer === name); return { name, jobs: js.length, completed: js.filter(j => j.status === 'completed').length, active: js.filter(j => j.status !== 'completed').length }; }).filter(x => x.jobs).sort((a, b) => b.jobs - a.jobs));
    protected priorityRows = computed(() =>
        (['high', 'medium', 'low'] as JobPriority[]).map(priority => ({
            priority,
            count: this.filteredJobs().filter(j => j.priority === priority).length,
            completed: this.filteredJobs().filter(
                j => j.priority === priority && j.status === 'completed'
            ).length
        }))
    );
    protected scheduleRows = computed(() => { const m = new Map<string, { date: string; scheduled: number; completed: number }>(); for (const j of this.filteredJobs()) { const k = j.scheduledDate || 'Undated'; const x = m.get(k) || { date: k, scheduled: 0, completed: 0 }; x.scheduled++; if (j.status === 'completed') x.completed++; m.set(k, x); } return [...m.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-8); });
    protected maxTech = computed(() => Math.max(1, ...this.techRows().map(x => x.assigned))); protected maxCustomer = computed(() => Math.max(1, ...this.customerRows().map(x => x.jobs))); protected maxSchedule = computed(() => Math.max(1, ...this.scheduleRows().map(x => x.scheduled)));
    async ngOnInit() { const n = new Date(); this.fromDate.set(this.iso(new Date(n.getFullYear(), n.getMonth(), 1))); this.toDate.set(this.iso(n)); try { const [jobs, techs] = await Promise.all([firstValueFrom(this.jobService.list()), this.auth.listTechnicians()]); this.jobs.set(jobs); this.technicians.set(techs); } catch (e) { this.error.set(e instanceof Error ? e.message : 'Unable to load reports.'); } finally { this.loading.set(false); } }
    protected setTab(t: Tab) { this.activeTab.set(t); } protected technicianName(id: string | null) { return this.technicians().find(t => t.uid === id)?.name || 'Unassigned'; } protected today() { return this.iso(new Date()); }
    protected reset() { 
        const n = new Date(); 
        this.fromDate.set(this.iso(new Date(n.getFullYear(), n.getMonth(), 1))); 
        this.toDate.set(this.iso(n)); this.technicianFilter.set('all'); 
        this.customerFilter.set('all'); this.statusFilter.set('all'); 
        this.priorityFilter.set('all'); 
    }
    protected exportExcel(): void {
        const headers = [
            'Job ID',
            'Title',
            'Customer',
            'Address',
            'Technician',
            'Scheduled Date',
            'Status',
            'Priority',
        ];

        const rows = this.filteredJobs().map((job) => [
            job.id,
            job.title,
            job.customer,
            job.address,
            this.technicianName(job.assignedTechnicianId) || 'Unassigned',
            job.scheduledDate,
            STATUS_LABELS[job.status],
            PRIORITY_LABELS[job.priority],
        ]);

        const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);

        // Set readable column widths.
        worksheet['!cols'] = [
            { wch: 24 },
            { wch: 28 },
            { wch: 24 },
            { wch: 32 },
            { wch: 22 },
            { wch: 16 },
            { wch: 18 },
            { wch: 14 },
        ];

        // Add filters to the header row.
        if (rows.length > 0) {
            worksheet['!autofilter'] = {
                ref: XLSX.utils.encode_range({
                    s: { r: 0, c: 0 },
                    e: { r: rows.length, c: headers.length - 1 },
                }),
            };
        }

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Job Report');

        const date = new Date().toISOString().slice(0, 10);
        XLSX.writeFile(workbook, `jobtrail-report-${date}.xlsx`);
    }
    private iso(d: Date) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
}
