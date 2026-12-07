import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  readonly returnUrl = input<string>();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly isRegisterMode = signal(false);
  protected readonly busy = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly form = this.fb.group({
    name: this.fb.control('', [Validators.maxLength(40)]),
    email: this.fb.control('', [Validators.required, Validators.email, Validators.maxLength(254)]),
    password: this.fb.control('', [Validators.required, Validators.minLength(6)]),
  });

  protected toggleMode(): void {
    this.isRegisterMode.update((value) => !value);
    this.errorMessage.set('');
    this.form.controls.name.updateValueAndValidity();
  }

  protected showError(controlName: 'name' | 'email' | 'password'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  protected async submit(): Promise<void> {
    this.errorMessage.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      if (this.isRegisterMode() && !this.form.controls.name.value.trim()) {
        this.form.controls.name.setErrors({ required: true });
      }
      return;
    }

    this.busy.set(true);
    try {
      const { name, email, password } = this.form.getRawValue();
      if (this.isRegisterMode()) {
        if (name.trim().length < 2) {
          this.form.controls.name.setErrors({ minlength: true });
          this.errorMessage.set('Enter your name (at least 2 characters).');
          return;
        }
        await this.auth.register(name, email, password);
      } else {
        await this.auth.login(email, password);
      }
      await this.router.navigateByUrl(this.safeReturnUrl());
    } catch (error: unknown) {
      this.errorMessage.set(this.friendlyAuthError(error));
    } finally {
      this.busy.set(false);
    }
  }

  private friendlyAuthError(error: unknown): string {
    const code = typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Email or password is incorrect.';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists. Sign in instead.';
      case 'auth/weak-password':
        return 'Choose a stronger password with at least 6 characters.';
      case 'auth/invalid-email':
        return 'Enter a valid email address.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please try again later.';
      case 'auth/network-request-failed':
        return 'Network error. Check your internet connection and try again.';
      default:
        return 'Unable to authenticate right now. Please try again.';
    }
  }

  private safeReturnUrl(): string {
    const url = this.returnUrl();
    return url && url.startsWith('/') && !url.startsWith('//') ? url : '/dashboard';
  }
}
