import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Job } from '../../../core/models/job.model';
import { makeJob } from '../../../core/testing/job-fixtures';
import { JobService } from '../../../core/services/job.service';
import { JobList } from './job-list';

describe('JobList', () => {
  const jobs = [
    makeJob({ id: '1', title: 'Replace gasket', status: 'assigned', scheduledDate: '2026-11-01' }),
    makeJob({
      id: '2',
      title: 'Calibrate sensor',
      customer: 'Sunrise Metallurgy',
      status: 'in-progress',
      scheduledDate: '2026-11-02',
    }),
    makeJob({ id: '3', title: 'Install logger', status: 'completed', scheduledDate: '2026-11-03' }),
  ];

  let fixture: ComponentFixture<JobList>;
  let service: jasmine.SpyObj<JobService>;

  beforeEach(async () => {
    service = jasmine.createSpyObj<JobService>('JobService', ['list', 'updateStatus']);
    service.list.and.returnValue(of(jobs));

    await TestBed.configureTestingModule({
      imports: [JobList],
      providers: [provideRouter([]), { provide: JobService, useValue: service }],
    }).compileComponents();

    fixture = TestBed.createComponent(JobList);
    fixture.detectChanges();
  });

  function titles(): (string | undefined)[] {
    const element: HTMLElement = fixture.nativeElement;
    return Array.from(element.querySelectorAll('.job h2')).map((heading) => heading.textContent?.trim());
  }

  function clickButton(selector: string, label: string): void {
    const element: HTMLElement = fixture.nativeElement;
    const button = Array.from(element.querySelectorAll<HTMLButtonElement>(selector)).find((candidate) =>
      candidate.textContent?.trim().startsWith(label),
    );
    button?.click();
    fixture.detectChanges();
  }

  it('lists every job, earliest date first', () => {
    expect(titles()).toEqual(['Replace gasket', 'Calibrate sensor', 'Install logger']);
  });

  it('filters by status', () => {
    clickButton('.chip', 'In progress');

    expect(titles()).toEqual(['Calibrate sensor']);
  });

  it('filters by search text across title, customer and address', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('#search');
    input.value = 'sunrise';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(titles()).toEqual(['Calibrate sensor']);
  });

  it('moves a job to its next status and shows the new badge', () => {
    const started: Job = { ...jobs[0], status: 'in-progress' };
    service.updateStatus.and.returnValue(of(started));

    clickButton('.btn-secondary', 'Start job');

    expect(service.updateStatus).toHaveBeenCalledWith('1', 'in-progress');
    const badge: HTMLElement = fixture.nativeElement.querySelector('.job .badge');
    expect(badge.textContent).toContain('In progress');
  });
});
