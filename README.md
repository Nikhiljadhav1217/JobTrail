# Jobtrail

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 20.3.37.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Role-aware Firebase authentication (Phase 2)

- New self-registered accounts are always assigned the `technician` role.
- Manager access must be granted manually by the Firebase project owner in `users/{uid}`; users cannot choose their own role in the registration form.
- The `firestore.rules` file contains the starter profile rules. Paste and publish these rules in Firebase Console → Firestore Database → Rules before testing sign-in/registration. All non-profile collections remain denied until their rules are implemented.
- After registering or signing in once, open Firestore → Data → `users` → the document whose ID equals the user's Firebase Authentication UID. To make the project owner's account a manager, change its `role` field from `technician` to `manager`, save, then sign out and sign in again.
- The technician `/my-work` route is currently an honest empty state. Assigned jobs are not connected to Firestore yet; cross-device job sharing is a subsequent phase.
