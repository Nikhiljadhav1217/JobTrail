
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { AuthService } from './core/services/auth.service';
import { NetworkService } from './core/services/network.service';
import { InstallPromptService } from './core/services/install-prompt.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            user: () => null,
            isLoggedIn: () => false,
            isManager: () => false,
            isTechnician: () => false,
            logout: jasmine.createSpy().and.resolveTo(),
          },
        },
        {
          provide: NetworkService,
          useValue: {},
        },
        {
          provide: InstallPromptService,
          useValue: { install: jasmine.createSpy() },
        },
      ],
    }).compileComponents();
  });

  it('creates the app component', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect(fixture.componentInstance).toBeTruthy();
  });
});