import { Injectable, signal } from '@angular/core';

/** Exposes the browser's online/offline state as a signal. */
@Injectable({ providedIn: 'root' })
export class NetworkService {
  private readonly isOnline = signal(typeof navigator === 'undefined' ? true : navigator.onLine);

  readonly online = this.isOnline.asReadonly();

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.isOnline.set(true));
      window.addEventListener('offline', () => this.isOnline.set(false));
    }
  }
}
