import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService, User } from './core/services/auth.service';
import { InstallPromptService } from './core/services/install-prompt.service';
import { NetworkService } from './core/services/network.service';
import { JobService } from './core/services/job.service';
import { Job } from './core/models/job.model';

type Theme = 'light' | 'dark';

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  route?: string[];
}

interface SearchGroup {
  title: string;
  results: SearchResult[];
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly network = inject(NetworkService);
  protected readonly installer = inject(InstallPromptService);
  protected readonly router = inject(Router);
  private readonly jobService = inject(JobService);

  protected readonly mobileMenuOpen = signal(false);
  protected readonly profileMenuOpen = signal(false);
  protected readonly theme = signal<Theme>(this.readTheme());
  protected readonly searchText = signal('');
  protected readonly searchOpen = signal(false);
  protected readonly searchLoading = signal(false);
  protected readonly searchError = signal('');
  private readonly jobs = signal<Job[]>([]);
  private readonly technicians = signal<User[]>([]);
  private searchRequest?: Promise<void>;
  private searchDebounce?: ReturnType<typeof setTimeout>;

  protected readonly searchGroups = computed<SearchGroup[]>(() => {
    const term = this.searchText().trim().toLocaleLowerCase();
    if (term.length < 2) return [];
    const jobs = this.jobs();

    const jobMatches = jobs
      .filter(job => [job.title, job.customer, job.address, job.id]
        .some(value => String(value ?? '').toLocaleLowerCase().includes(term)))
      .slice(0, 6)
      .map(job => ({
        id: job.id,
        title: job.title || 'Untitled job',
        subtitle: `${job.customer || 'No customer'} · ${job.status}`,
        route: this.auth.isManager() ? ['/jobs', job.id] : ['/my-work']
      }));

    const customerMap = new Map<string, Job>();
    for (const job of jobs) {
      const customer = job.customer?.trim();
      if (customer && customer.toLocaleLowerCase().includes(term) &&
          !customerMap.has(customer.toLocaleLowerCase())) {
        customerMap.set(customer.toLocaleLowerCase(), job);
      }
    }
    const customerMatches = [...customerMap.entries()].slice(0, 5).map(([key, job]) => ({
      id: key,
      title: job.customer,
      subtitle: 'Customer · open related job',
      route: this.auth.isManager() ? ['/jobs', job.id] : ['/my-work']
    }));

    const technicianMatches = this.auth.isManager()
      ? this.technicians()
          .filter(user => [user.name, user.email].some(value => value.toLocaleLowerCase().includes(term)))
          .slice(0, 5)
          .map(user => ({ id: user.uid, title: user.name, subtitle: user.email || 'Technician' }))
      : [];

    return [
      { title: 'Jobs', results: jobMatches },
      { title: 'Customers', results: customerMatches },
      { title: 'Technicians', results: technicianMatches }
    ].filter(group => group.results.length > 0);
  });

  constructor() { this.applyTheme(this.theme()); }

  protected toggleTheme(): void {
    const next: Theme = this.theme() === 'light' ? 'dark' : 'light';
    this.theme.set(next);
    this.applyTheme(next);
    try { localStorage.setItem('jobtrail.theme', next); } catch { /* Session-only fallback. */ }
  }
  protected toggleMobileMenu(): void { this.mobileMenuOpen.update(v => !v); }
  protected closeMobileMenu(): void { this.mobileMenuOpen.set(false); }
  protected toggleProfileMenu(): void { this.profileMenuOpen.update(open => !open); }
  protected closeProfileMenu(): void { this.profileMenuOpen.set(false); }

  protected async signOut(): Promise<void> {
    this.closeMobileMenu();
    this.closeProfileMenu();
    this.closeSearch();
    await this.auth.logout();
    await this.router.navigate(['/login']);
  }
  protected install(): void { void this.installer.install(); }
  private readTheme(): Theme {
    try { return localStorage.getItem('jobtrail.theme') === 'dark' ? 'dark' : 'light'; }
    catch { return 'light'; }
  }
  private applyTheme(theme: Theme): void {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset['theme'] = theme;
      document.documentElement.style.colorScheme = theme;
    }
  }

  protected onSearchInput(event: Event): void {
    this.searchText.set((event.target as HTMLInputElement).value);
    this.searchOpen.set(true);
    this.searchError.set('');
    if (this.searchDebounce) clearTimeout(this.searchDebounce);
    if (this.searchText().trim().length >= 2) {
      this.searchDebounce = setTimeout(() => void this.loadSearchData(), 250);
    }
  }
  protected onSearchFocus(): void {
    this.searchOpen.set(true);
    if (this.searchText().trim().length >= 2) void this.loadSearchData();
  }
  protected async search(): Promise<void> {
    if (!this.searchText().trim()) return;
    this.searchOpen.set(true);
    await this.loadSearchData();
    const firstResult = this.searchGroups()[0]?.results[0];
    if (firstResult?.route) this.openSearchResult(firstResult);
  }
  protected openSearchResult(result: SearchResult): void {
    this.searchOpen.set(false);
    if (result.route) void this.router.navigate(result.route);
  }
  protected closeSearch(): void { this.searchOpen.set(false); }
  protected onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') this.closeSearch();
  }

  private async loadSearchData(): Promise<void> {
    if (this.searchRequest) return this.searchRequest;
    this.searchLoading.set(true);
    this.searchRequest = (async () => {
      try {
        const currentUser = this.auth.user();
        if (!currentUser) return;
        const jobsPromise = currentUser.role === 'manager'
          ? firstValueFrom(this.jobService.list())
          : firstValueFrom(this.jobService.listAssignedTo(currentUser.uid));
        const [jobs, technicians] = await Promise.all([
          jobsPromise,
          currentUser.role === 'manager' ? this.auth.listTechnicians() : Promise.resolve([])
        ]);
        this.jobs.set(jobs);
        this.technicians.set(technicians);
      } catch (error) {
        console.error('Global search failed.', error);
        this.searchError.set('Search could not load. Please try again.');
      } finally {
        this.searchLoading.set(false);
        this.searchRequest = undefined;
      }
    })();
    return this.searchRequest;
  }
}
