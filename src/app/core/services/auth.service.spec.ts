import { TestBed } from '@angular/core/testing';
import type { onAuthStateChanged } from 'firebase/auth';
import { AuthService, AUTH_STATE_CHANGED } from './auth.service';

describe('AuthService', () => {
  const fakeAuthStateChanged: typeof onAuthStateChanged = (
    _auth,
    callback
  ) => {
    if (typeof callback === 'function') {
      callback(null);
    } else {
      callback.next(null);
    }

    return () => undefined;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        {
          provide: AUTH_STATE_CHANGED,
          useValue: fakeAuthStateChanged,
        },
      ],
    });
  });

  it('should be created', () => {
    const service = TestBed.inject(AuthService);
    expect(service).toBeTruthy();
  });

  it('starts signed out when Firebase has no user', async () => {
    const service = TestBed.inject(AuthService);

    await service.waitUntilReady();

    expect(service.isLoggedIn()).toBeFalse();
    expect(service.user()).toBeNull();
  });
});