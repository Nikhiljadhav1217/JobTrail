import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Job } from '../../../core/models/job.model';
import { makeJob } from '../../../core/testing/job-fixtures';
import { JobService } from '../../../core/services/job.service';
import { JobDetail } from './job-detail';

describe('JobDetail', () => {
  const job = makeJob({ id: '5', title: 'Replace gasket', status: 'assigned' });

  let fixture: ComponentFixture<JobDetail>;
  let service: jasmine.SpyObj<JobService>;
  let router: Router;

  beforeEach(async () => {
    service = jasmine.createSpyObj<JobService>('JobService', ['get', 'updateStatus', 'remove']);

    await TestBed.configureTestingModule({
      imports: [JobDetail],
      providers: [provideRouter([]), { provide: JobService, useValue: service }],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(JobDetail);
    fixture.componentRef.setInput('id', '5');
  });

  function clickButton(label: string): void {
    const element: HTMLElement = fixture.nativeElement;
    const button = Array.from(element.querySelectorAll<HTMLButtonElement>('button')).find(
      (candidate) => candidate.textContent?.trim() === label,
    );
    button?.click();
    fixture.detectChanges();
  }

  it('shows the job it loaded', () => {
    service.get.and.returnValue(of(job));

    fixture.detectChanges();

    expect(service.get).toHaveBeenCalledWith('5');
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Replace gasket');
  });

  it('moves the job to its next status', () => {
    service.get.and.returnValue(of(job));
    const started: Job = { ...job, status: 'in-progress' };
    service.updateStatus.and.returnValue(of(started));
    fixture.detectChanges();

    clickButton('Start job');

    expect(service.updateStatus).toHaveBeenCalledWith('5', 'in-progress');
    expect(fixture.nativeElement.querySelector('.badge').textContent).toContain('In progress');
  });

  it('asks for confirmation before deleting, then returns to the list', () => {
    service.get.and.returnValue(of(job));
    service.remove.and.returnValue(of(undefined));
    fixture.detectChanges();

    clickButton('Delete');
    expect(service.remove).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Delete this job?');

    clickButton('Yes, delete');
    expect(service.remove).toHaveBeenCalledWith('5');
    expect(router.navigate).toHaveBeenCalledWith(['/jobs']);
  });

  it('shows an error when the job cannot be found', () => {
    service.get.and.returnValue(throwError(() => new Error('not found')));

    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('could not find');
  });
});
