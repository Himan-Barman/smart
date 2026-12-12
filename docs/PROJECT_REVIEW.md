# Smart Campus: engineering and experience review

Reviewed and updated: 12 December 2026.

## Scope and architecture

The project is a React/TypeScript SPA backed by an Express modular monolith and PostgreSQL through Prisma. The review covered the application shell, authentication, API client, context/state, shared components, styles, feature routes, schema, and deployment scripts. Browser checks used the local development site and explicit sample-data sessions. Existing unrelated working-tree changes were preserved.

The modular backend is a sensible starting point. The principal problem was the mismatch between real server-backed features and demo-only academic operations: the interface presented both as equally authoritative. This update makes that boundary explicit. It does not implement a university's complete student-information or payment system.

## Findings addressed

| Priority | Finding | Change |
| --- | --- | --- |
| Critical | Startup recreated an admin with a hardcoded password, deleting related data. | Removed seeding from deployment startup. Manual setup requires environment-provided credentials and preserves existing accounts. No setup script was executed. |
| High | A failed login could silently authenticate a local demo persona. | Removed credential fallback. Preview access is explicit and gated by development mode or the build-time demo flag. |
| High | Bootstrap, calendar, attendance roster, and notification failures could display sample records. | Removed those live-session fallbacks. Added error/retry handling, empty initialization, and a visible demo banner. Bootstrap query failures return 503. |
| High | Assignments, exams, grades, fees, and admissions were local browser records presented as institutional data. | Confined the operations store to demo sessions and session storage. Guarded real-account routes and mutations, and removed unavailable services from primary navigation. |
| High | Feedback list/bootstrap queries returned other users' feedback. | Non-admin users receive their own feedback; review status updates require an administrator. |
| High | A submitter could resolve their own grievance; unrelated faculty could update admin-assigned grievances. | Added server-side ownership and reviewer checks. Grievance submitter identity now comes from the authenticated account. |
| High | Production credentialed CORS reflected arbitrary wildcard origins. | Production accepts same-origin requests and exact configured origins; development wildcard behavior is retained. Single-host cookies default to SameSite=Lax. |
| High | Signup endpoints lacked the login endpoint's rate limiting, and OTP generation used Math.random. | Added a shared activation rate limit and cryptographic randomInt OTP generation. |
| Medium | Invalid request fields became generic server errors. | Zod validation and malformed JSON now return 400. Service failures retain their status. |
| Medium | Notifications made live requests during demo sessions and left failures unhandled. | Added role-specific demo notification state, shared unread synchronization, keyboard actions, and live loading/error/retry states. |
| Medium | Several optimistic writes left incorrect UI state after failure. | Added error reporting and authoritative data reload for feedback, skills, notices, grievances, booking cancellation, and subject mutations. |
| Medium | All pages and heavy attendance dependencies loaded at startup. | Lazy-loaded feature screens with loading and error boundaries. Enabled CSS minification. |
| Medium | Modal focus escaped into the page, and hidden mobile navigation remained keyboard-accessible. | Added focus trapping/restoration, Escape handling, inert closed drawers, and inert background content while the drawer is open. |
| Medium | Authentication used a fixed-height shell that could clip content. | Allowed the form shell to grow and scroll naturally. |
| UX | Repeated dashboard metrics and long marketing copy competed with daily tasks. | Replaced the dashboard hierarchy and public homepage; updated shared colors, surfaces, spacing, navigation, and authentication styling. |
| UX | Dashboard could call a past exam/class the next upcoming event. | Focused the dashboard on today's actual slots, with explicit finished/in-progress states and overdue task labels. |

## Visual system

- **Forest & Ivory:** deep forest primary (#214E42), muted green secondary (#476B57), warm neutral page background (#F6F7F4), white surfaces, and restrained amber for attention states.
- One overview heading, one row of four useful metrics, then timetable and attention items, followed by notices and quick access. Detailed grades and fee histories remain in their respective demo screens.
- Quiet desktop navigation with grouped academic/campus tasks. Mobile uses a drawer and quick navigation.
- Public homepage leads with the purpose of the portal and a single sign-in action. Existing campus artwork is reused. Unsupported accessibility certifications and enterprise claims were removed.
- Shared typography, border, radius, status, and focus tokens continue to serve the feature pages. The homepage and dashboard were rebuilt; feature-specific business screens inherit the shared design updates rather than being replaced wholesale.

## Verification

- `npm run build`: frontend TypeScript/Vite and backend Prisma generation/TypeScript checks.
- `npm --prefix backend test`: 10 passing checks including nested HTTP middleware cases. Coverage includes grievance ownership/reviewer rules, production origin policy, malformed JSON, invalid fields, and retryable service errors.
- Browser review: desktop homepage and student dashboard; 400px homepage, sign-in form, student dashboard, mobile drawer, and Escape close behavior. Also checked the administrator dashboard and demo notification read-state synchronization.
- The initial entry JavaScript changed from approximately **1,285.53 KB / 369.70 KB gzip** to **270.96 KB / 83.98 KB gzip**. This is the entry chunk, not total application transfer; shared/authentication and page chunks are additional requests.
- Initial common CSS is approximately **189.24 KB / 27.49 KB gzip**, with attendance CSS deferred to its feature chunk. The baseline combined CSS was 374.84 KB / 49.18 KB gzip.
- Live database, email delivery, QR camera capture, and real multi-user transactions were not validated. The local browser's backend refresh request encountered connection refusal during visual checks. Demo UI verification does not establish backend connectivity.

## Remaining work before a production academic rollout

1. **Persist academic operations.** Add relational models and authenticated services for enrollment, assessments, submissions, marks, fee invoices/receipts, and admissions. Define publication and grading rules with the institution. Replace the guarded demo services only after integration tests exist. Payment capture requires a real provider, server-side verification, and idempotent webhooks.
2. **Make concurrent writes safe.** Exercise booking overlap checks, attendance session creation, and OTP consumption against a disposable PostgreSQL instance. Use transactions/constraints appropriate to each workflow; current read-then-write checks need concurrency testing.
3. **Separate data loading by feature.** AppContext still owns many domains and polling loops. Move queries, mutations, cancellation, and caches into feature hooks. Bootstrap currently favors explicit failure over a partially complete response; feature-level status would improve resilience.
4. **Move runtime schema changes to migrations.** Attendance, notices, auth-session, and room-booking helpers include schema recovery work. Verify deployment migrations and remove request-time DDL once compatibility is established.
5. **Extend authorization tests.** Add database-backed tests for every role on attendance, schedules, notifications, departments, and user administration. Faculty grievance review is scoped to the TEACHER queue because the schema has no individual assignee field; add assignee IDs if cases must be private to a specific faculty member.
6. **Consolidate remaining styles.** Several feature files still contain extensive legacy CSS and inline layout rules. Migrate them incrementally to shared components and remove overlapping responsive overrides with screenshot comparisons. New homepage/dashboard styles are scoped to avoid disrupting those screens.
7. **Complete release validation.** Test real sign-in/refresh/logout, email activation, browser back/forward, keyboard-only workflows, camera permission denial, long institutional data, and tablet widths. Add CI, automated accessibility checks, and an institution-approved audit log. This review is not a WCAG certification or penetration test.

## Deployment notes

No database reset, migration deployment, live account modification, or website publication was performed. For split frontend/API hosting, set an exact `CORS_ORIGIN` and review cookie SameSite requirements. Existing environments using `REFRESH_COOKIE_SAME_SITE=none` retain that explicit value; the Render single-host configuration now uses `lax`.

Create a first administrator deliberately with `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters), then run `npm --prefix backend run seed:admin`. Existing accounts are not reset by this command. Previously deployed known credentials should be rotated through your normal administration process.
