# JobTrail SCSS Refactor — Phase 2

## Changes
- Moved the Jobs List-specific styles (`.toolbar`, `.chips`, `.chip`, `.grid`, `.job`, `.job-top`, `.priority`, `.badge`, `.empty`) into `src/app/pages/jobs/job-list/job-list.scss`.
- Moved the job detail layout styles (`.detail-head`, `.details`) into `src/app/pages/jobs/job-detail/job-detail.scss`. The `.badge` styles are also included in Job Detail because that template uses the same badge class.
- Moved the login-only `.auth` layout into `src/app/pages/login/login.scss`.
- Kept shared layout primitives, buttons, form controls, theme variables, global focus styles, and reduced-motion rules in `src/styles.scss`.
- Did not intentionally change HTML, TypeScript, routes, application logic, or design values.

## Verification
This archive has not been built in the user's Windows environment. Run `npm ci` and `npx ng build --configuration development`, then visually check the list, detail, and login pages in light and dark themes.
