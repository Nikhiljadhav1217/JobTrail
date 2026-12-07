import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs, query, where, setDoc, serverTimestamp, } from 'firebase/firestore';
import { firebaseAuth, firestore } from './firebase.config';

export const AUTH_STATE_CHANGED = new InjectionToken<
  typeof onAuthStateChanged
>('AUTH_STATE_CHANGED', {
  providedIn: 'root',
  factory: () => onAuthStateChanged,
});

export type UserRole = 'manager' | 'technician';

export interface User {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
}

interface UserProfileDocument {
  uid?: string;
  name?: string;
  email?: string;
  role?: UserRole;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly currentUser = signal<User | null>(null);
  private readonly readyState = signal(false);

  readonly user = this.currentUser.asReadonly();
  readonly isLoggedIn = computed(() => this.currentUser() !== null);
  readonly isReady = this.readyState.asReadonly();
  readonly role = computed(() => this.currentUser()?.role ?? null);
  readonly isManager = computed(() => this.role() === 'manager');
  readonly isTechnician = computed(() => this.role() === 'technician');
  private readonly authStateChanged = inject(AUTH_STATE_CHANGED);

  private readonly readyPromise = new Promise<void>((resolve) => {
    this.authStateChanged(
      firebaseAuth,
      async (firebaseUser) => {
        try {
          this.currentUser.set(firebaseUser ? await this.loadOrCreateProfile(firebaseUser) : null);
        } catch (error) {
          // Don't grant manager access if the profile cannot be read. A Firestore rules/config
          // problem should be visible during setup, while the safe UI fallback is technician.
          console.error('Unable to load JobTrail user profile.', error);
          this.currentUser.set(firebaseUser ? this.mapUser(firebaseUser, 'technician') : null);
        } finally {
          if (!this.readyState()) {
            this.readyState.set(true);
            resolve();
          }
        }
      },
      (error) => {
        console.error('Firebase authentication state failed.', error);
        this.currentUser.set(null);
        if (!this.readyState()) {
          this.readyState.set(true);
          resolve();
        }
      },
    );
  });

  /** Resolves once Firebase has restored the persisted session and loaded its role. */
  async waitUntilReady(): Promise<void> {
    await this.readyPromise;
  }

  async login(email: string, password: string): Promise<void> {
    await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
    await this.waitUntilReady();
    // Refresh after sign-in in case the profile was created in another session.
    if (firebaseAuth.currentUser) {
      this.currentUser.set(await this.loadOrCreateProfile(firebaseAuth.currentUser));
    }
  }

  async register(name: string, email: string, password: string): Promise<void> {
    const displayName = name.trim();
    const credential = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
    if (displayName) {
      await updateProfile(credential.user, { displayName });
    }

    // Self-registration always creates a technician. A manager role must be assigned by an
    // administrator in Firestore; the public registration form never accepts a role.
    const profile: User = this.mapUser(credential.user, 'technician', displayName);
    await setDoc(doc(firestore, 'users', credential.user.uid), {
      ...profile,
      createdAt: serverTimestamp(),
    });
    this.currentUser.set(profile);
  }

  async logout(): Promise<void> {
    await signOut(firebaseAuth);
    this.currentUser.set(null);
  }

  private async loadOrCreateProfile(firebaseUser: FirebaseUser): Promise<User> {
    const profileRef = doc(firestore, 'users', firebaseUser.uid);
    const profileSnapshot = await getDoc(profileRef);
    if (profileSnapshot.exists()) {
      const profile = profileSnapshot.data() as UserProfileDocument;
      const role: UserRole = profile.role === 'manager' ? 'manager' : 'technician';
      return this.mapUser(firebaseUser, role, profile.name);
    }

    // Existing Firebase Auth accounts created before profile documents existed become technicians.
    const profile = this.mapUser(firebaseUser, 'technician');
    await setDoc(profileRef, { ...profile, createdAt: serverTimestamp() });
    return profile;
  }

  private mapUser(user: FirebaseUser, role: UserRole, nameOverride?: string): User {
    return {
      uid: user.uid,
      name: nameOverride || user.displayName || user.email?.split('@')[0] || 'JobTrail User',
      email: user.email || '',
      role,
    };
  }

  async listTechnicians(): Promise<User[]> {
    const currentUser = this.currentUser();

    if (!currentUser || currentUser.role !== 'manager') {
      throw new Error('Only managers can list technicians.');
    }

    const techniciansQuery = query(
      collection(firestore, 'users'),
      where('role', '==', 'technician')
    );

    const snapshot = await getDocs(techniciansQuery);

    return snapshot.docs.map(document => {
      const profile = document.data() as UserProfileDocument;

      return {
        uid: document.id,
        name: profile.name ?? 'Technician',
        email: profile.email ?? '',
        role: 'technician',
      };
    });
  }
}
