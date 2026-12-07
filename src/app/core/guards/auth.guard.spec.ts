
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  let auth: {
    waitUntilReady: jasmine.Spy;
    isLoggedIn: jasmine.Spy;
  };

  beforeEach(() => {
    auth = {
      waitUntilReady: jasmine.createSpy().and.resolveTo(),
      isLoggedIn: jasmine.createSpy(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
      ],
    });
  });

  async function runGuard(url: string) {
    return TestBed.runInInjectionContext(() =>
      authGuard(
        {} as ActivatedRouteSnapshot,
        { url } as RouterStateSnapshot,
      ),
    );
  }

  it('allows a signed-in user', async () => {
    auth.isLoggedIn.and.returnValue(true);

    expect(await runGuard('/jobs')).toBeTrue();
    expect(auth.waitUntilReady).toHaveBeenCalled();
  });

  it('redirects a signed-out user to login', async () => {
    auth.isLoggedIn.and.returnValue(false);

    const result = await runGuard('/jobs/3');

    expect(result instanceof UrlTree).toBeTrue();
    const tree = result as UrlTree;
    expect(tree.queryParams['returnUrl']).toBe('/jobs/3');
    expect(TestBed.inject(Router).serializeUrl(tree)).toContain('/login');
  });
});