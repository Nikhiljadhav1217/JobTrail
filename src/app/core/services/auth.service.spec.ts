
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { firebaseAuth } from './firebase.config';
import * as firebaseAuthApi from 'firebase/auth';

describe('AuthService', () => {
  beforeEach(() => {
    spyOn(firebaseAuthApi, 'onAuthStateChanged').and.callFake(
      (_auth, callback: any) => {
        callback(null);
        return () => {};
      }
    );

    TestBed.configureTestingModule({
      providers: [AuthService],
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