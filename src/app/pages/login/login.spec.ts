
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { Login } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let router: Router;
  let auth: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    auth = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['login', 'register'],
    );
    auth.login.and.resolveTo();
    auth.register.and.resolveTo();

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
    fixture = TestBed.createComponent(Login);
  });

  function fillLoginForm(): void {
    const element = fixture.nativeElement as HTMLElement;
    const email = element.querySelector<HTMLInputElement>('#email');
    const password = element.querySelector<HTMLInputElement>('#password');

    if (!email || !password) {
      throw new Error('Login form email/password inputs were not found.');
    }

    email.value = 'asha@example.com';
    email.dispatchEvent(new Event('input', { bubbles: true }));

    password.value = 'secret123';
    password.dispatchEvent(new Event('input', { bubbles: true }));
  }

  it('creates the login component', () => {
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('does not call login when the form is invalid', async () => {
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form');
    form.dispatchEvent(new Event('submit', { bubbles: true }));
    await fixture.whenStable();

    expect(auth.login).not.toHaveBeenCalled();
  });

  it('logs in and navigates to the requested page', async () => {
    fixture.componentRef.setInput('returnUrl', '/jobs/3');
    fixture.detectChanges();

    fillLoginForm();
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form');
    form.dispatchEvent(new Event('submit', { bubbles: true }));
    await fixture.whenStable();

    expect(auth.login).toHaveBeenCalledWith(
      'asha@example.com',
      'secret123',
    );
    expect(router.navigateByUrl).toHaveBeenCalledWith('/jobs/3');
  });

  it('uses the dashboard for an external return URL', async () => {
    fixture.componentRef.setInput('returnUrl', '//evil.example.com');
    fixture.detectChanges();

    fillLoginForm();

    const form = fixture.nativeElement.querySelector('form');
    form.dispatchEvent(new Event('submit', { bubbles: true }));
    await fixture.whenStable();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/dashboard');
  });
});