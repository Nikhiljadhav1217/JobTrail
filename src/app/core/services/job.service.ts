
import { Injectable, inject } from '@angular/core';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { from, map, Observable, switchMap, throwError } from 'rxjs';

import { Job, JobDraft, JobStatus } from '../models/job.model';
import { AuthService } from './auth.service';
import { firestore } from './firebase.config';

@Injectable({ providedIn: 'root' })
export class JobService {
  private readonly auth = inject(AuthService);
  private readonly jobsCollection = collection(firestore, 'jobs');

  /** Manager: retrieve all jobs. */
  list(): Observable<Job[]> {
    return from(getDocs(this.jobsCollection)).pipe(
      map(snapshot =>
        snapshot.docs.map(item => this.toJob(item.id, item.data()))
      )
    );
  }

  /** Technician: retrieve only jobs assigned to that Firebase UID. */
  listAssignedTo(technicianId: string): Observable<Job[]> {
    const assignedQuery = query(
      this.jobsCollection,
      where('assignedTechnicianId', '==', technicianId)
    );

    return from(getDocs(assignedQuery)).pipe(
      map(snapshot =>
        snapshot.docs.map(item => this.toJob(item.id, item.data()))
      )
    );
  }

  get(id: string): Observable<Job> {
    return from(getDoc(doc(firestore, 'jobs', id))).pipe(
      map(snapshot => {
        if (!snapshot.exists()) {
          throw new Error('Job not found.');
        }

        return this.toJob(snapshot.id, snapshot.data());
      })
    );
  }

  create(draft: JobDraft): Observable<Job> {
    const manager = this.auth.user();

    if (!manager || manager.role !== 'manager') {
      return throwError(
        () => new Error('Only managers can create jobs.')
      );
    }

    const data = {
      ...draft,
      createdBy: manager.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    return from(addDoc(this.jobsCollection, data)).pipe(
      switchMap(reference => this.get(reference.id))
    );
  }

  update(id: string, draft: JobDraft): Observable<Job> {
    const data = {
      ...draft,
      updatedAt: serverTimestamp(),
    };

    return from(updateDoc(doc(firestore, 'jobs', id), data)).pipe(
      switchMap(() => this.get(id))
    );
  }

  updateStatus(id: string, status: JobStatus): Observable<Job> {
    return from(
      updateDoc(doc(firestore, 'jobs', id), {
        status,
        updatedAt: serverTimestamp(),
      })
    ).pipe(switchMap(() => this.get(id)));
  }

  remove(id: string): Observable<void> {
    return from(deleteDoc(doc(firestore, 'jobs', id)));
  }

  private toJob(id: string, data: Record<string, any>): Job {
    const createdAt = data['createdAt'];

    const createdAtIso =
      typeof createdAt?.toDate === 'function'
        ? createdAt.toDate().toISOString()
        : typeof createdAt === 'string'
          ? createdAt
          : '';

    return {
      id,
      title: data['title'] ?? '',
      customer: data['customer'] ?? '',
      address: data['address'] ?? '',
      priority: data['priority'] ?? 'medium',
      status: data['status'] ?? 'assigned',
      scheduledDate: data['scheduledDate'] ?? '',
      notes: data['notes'] ?? '',
      assignedTechnicianId: data['assignedTechnicianId'] ?? null,
      createdBy: data['createdBy'] ?? '',
      createdAt: createdAtIso,
    };
  }
}