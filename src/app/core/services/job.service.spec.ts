
import { TestBed } from '@angular/core/testing';
import { JobDraft } from '../models/job.model';
import { AuthService } from './auth.service';
import { firestoreApi } from './firestore-api';
import { JobService } from './job.service';
import type { CollectionReference, DocumentData, QuerySnapshot, DocumentSnapshot, } from 'firebase/firestore';

describe('JobService', () => {
  let service: JobService;
  let authSpy: jasmine.SpyObj<AuthService>;

  const draft: JobDraft = {
    title: 'Inspect burner',
    customer: 'ACME Forge',
    address: '1 Main Street',
    priority: 'medium',
    status: 'assigned',
    scheduledDate: '2026-11-02',
    notes: '',
    assignedTechnicianId: null,
  };

  beforeEach(() => {
    authSpy = jasmine.createSpyObj<AuthService>('AuthService', ['user']);
    authSpy.user.and.returnValue({
      uid: 'manager-1',
      name: 'Manager',
      email: 'manager@example.com',
      role: 'manager',
    });

    TestBed.configureTestingModule({
      providers: [
        JobService,
        { provide: AuthService, useValue: authSpy },
      ],
    });

    spyOn(firestoreApi, 'collection').and.returnValue(
      {} as CollectionReference<DocumentData>
    );
    spyOn(firestoreApi, 'getDocs').and.returnValue(
      Promise.resolve({ docs: [] } as unknown as QuerySnapshot<DocumentData>)
    );
    spyOn(firestoreApi, 'getDoc').and.returnValue(
      Promise.resolve({
        id: 'job-1',
        exists: () => true,
        data: () => ({
          title: 'Inspect burner',
          customer: 'ACME Forge',
          address: '1 Main Street',
          priority: 'medium',
          status: 'assigned',
          scheduledDate: '2026-11-02',
          notes: '',
          assignedTechnicianId: null,
          createdBy: 'manager-1',
          createdAt: '2026-10-29T00:00:00.000Z',
        }),
      } as unknown as DocumentSnapshot<DocumentData>)
    );

    service = TestBed.inject(JobService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('lists jobs from Firestore', (done) => {
    (firestoreApi.getDocs as jasmine.Spy).and.returnValue(
      Promise.resolve({
        docs: [{
          id: 'job-1',
          data: () => ({ ...draft, createdBy: 'manager-1' }),
        }],
      })
    );

    service.list().subscribe((jobs) => {
      expect(jobs.length).toBe(1);
      expect(jobs[0].id).toBe('job-1');
      expect(jobs[0].title).toBe('Inspect burner');
      done();
    });
  });

  it('does not allow a technician to create jobs', (done) => {
    authSpy.user.and.returnValue({
      uid: 'tech-1',
      name: 'Technician',
      email: 'tech@example.com',
      role: 'technician',
    });

    service.create(draft).subscribe({
      error: (error: Error) => {
        expect(error.message).toBe('Only managers can create jobs.');
        done();
      },
    });
  });
});