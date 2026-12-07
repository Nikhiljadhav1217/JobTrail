import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { makeJob } from '../../../core/testing/job-fixtures';
import { JobService } from '../../../core/services/job.service';
import { JobForm } from './job-form';
import { AuthService } from '../../../core/services/auth.service';

describe('JobForm', () => {
  let fixture: ComponentFixture<JobForm>;
  let service: jasmine.SpyObj<JobService>;
  let router: Router;
  let authService: jasmine.SpyObj<AuthService>;

  
  beforeEach(async () => {
  // 1. Create JobService mock
  service = jasmine.createSpyObj<JobService>(
    'JobService',
    ['get', 'create', 'update']
  );

  // 2. Create AuthService mock BEFORE configuring TestBed
  authService = jasmine.createSpyObj<AuthService>(
    'AuthService',
    ['listTechnicians']
  );

  authService.listTechnicians.and.returnValue(
    Promise.resolve([])
  );

  // 3. Configure providers after both mocks exist
  await TestBed.configureTestingModule({
    imports: [JobForm],
    providers: [
      provideRouter([]),
      { provide: JobService, useValue: service },
      { provide: AuthService, useValue: authService },
    ],
  }).compileComponents();

  // 4. Create component
  router = TestBed.inject(Router);
  spyOn(router, 'navigate').and.resolveTo(true);

  fixture = TestBed.createComponent(JobForm);
  });

  function fill(selector: string, value: string): void {
    const field: HTMLInputElement | HTMLTextAreaElement = fixture.nativeElement.querySelector(selector);
    field.value = value;
    field.dispatchEvent(new Event('input'));
  }

  function submit(): void {
    (fixture.nativeElement as HTMLElement).querySelector('form')?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  it('shows errors and does not save when required fields are empty', () => {
    fixture.detectChanges();

    submit();

    expect(service.create).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelectorAll('.field-error').length).toBeGreaterThan(0);
  });

  it('creates a job from valid input and opens its detail page', () => {
    service.create.and.returnValue(of(makeJob({ id: '7' })));
    fixture.detectChanges();

    fill('#title', 'Fix boiler');
    fill('#customer', 'ACME Forge');
    fill('#address', '12 Main Street');
    submit();

    expect(service.create).toHaveBeenCalledWith(
      jasmine.objectContaining({ title: 'Fix boiler', customer: 'ACME Forge', address: '12 Main Street' }),
    );
    expect(router.navigate).toHaveBeenCalledWith(['/jobs', '7']);
  });

  it('loads an existing job into the form when editing', () => {
    service.get.and.returnValue(of(makeJob({ id: '2', title: 'Replace valve' })));
    fixture.componentRef.setInput('id', '2');

    fixture.detectChanges();

    expect(service.get).toHaveBeenCalledWith('2');
    const title: HTMLInputElement = fixture.nativeElement.querySelector('#title');
    expect(title.value).toBe('Replace valve');
  });

  it('saves changes with update() when editing', () => {
    service.get.and.returnValue(of(makeJob({ id: '2' })));
    service.update.and.returnValue(of(makeJob({ id: '2', title: 'Replace valve' })));
    fixture.componentRef.setInput('id', '2');
    fixture.detectChanges();

    fill('#title', 'Replace valve');
    submit();

    expect(service.update).toHaveBeenCalledWith('2', jasmine.objectContaining({ title: 'Replace valve' }));
    expect(router.navigate).toHaveBeenCalledWith(['/jobs', '2']);
  });
});
