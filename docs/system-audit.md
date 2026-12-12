# Smart Campus system audit

Reviewed 13 December 2026. This document describes the production architecture and the boundaries that must remain explicit as the project grows.

## Current architecture

```text
Browser (React/Vite)
  -> /api/v1 (Express, authenticated routes)
  -> role and record scope checks
  -> Prisma / PostgreSQL
  -> immutable Docker image released by GitHub Actions
  -> AWS updater applies migrations before starting the new image
```

`RegisteredPerson` is the admin-managed directory entry that authorizes activation. `User` is the activated account. A refresh cookie identifies `AuthSession`; short lived access tokens identify requests. The API now checks that the session is active and takes the role and department from the current database row on every protected request. The browser route list is presentation only, not an authorization boundary.

## Feature ownership and access

| Workflow | Source of truth | Admin | Faculty | Student / applicant |
| --- | --- | --- | --- | --- |
| Directory and activated users | `RegisteredPerson`, `User` | Manage | No directory access | Activate only after directory entry |
| Timetable and departments | `ScheduleSlot`, `Department` and children | Manage | Assigned course access | Own timetable |
| Attendance | `AttendanceSession`, `AttendanceRecord` | Manage | Assigned class sessions | Own marks |
| Assignments and submissions | `AcademicAssignment`, `AcademicSubmission` | Manage | Own assigned courses | Own class and submission |
| Exams and results | `AcademicExam`, `AcademicMark` | Manage | Assigned courses | Own published results |
| Fees | `FeeInvoice` | Issue and record verified offline settlement | No access | Own invoices and receipts |
| Admissions | `AdmissionApplication` | Review and decide | No access | Public application form |
| Notices, rooms, bookings | Their database tables | Manage | Scope varies by module | Targeted read access |
| Grievances | `Grievance` | All | Own department when assigned to faculty | Own submissions |
| Change history | `AuditEvent` | Read | No access | No access |

## Faults found and addressed in this release

1. Assignments, exams, marks, fees, admissions, and the academic roster existed only in browser demo data. Live actions displayed an unavailable message. They now have PostgreSQL tables, API routes, and frontend requests. A real student sees only records tied to their directory ID; exam scheduling creates draft marks for eligible registered students.
2. Access tokens carried a role that could remain valid after an administrator changed an account or a session was revoked. Protected requests now verify the live session and current user row. A database outage returns a retryable service error instead of pretending the user signed out.
3. Faculty could read any grievance assigned to the generic faculty role. Faculty now see and update only complaints from their department; harassment goes to an administrator by default.
4. OTP values were stored in plain text and had only IP based throttling. New OTPs are HMAC hashes with a five attempt limit per issued code.
5. A user could change their institutional email in their profile without verification, diverging from the admin directory. Email changes now require administrator action; profile name and phone updates synchronize with the directory row.
6. The student fee screen offered a payment button without a payment processor. Students now see invoices and receipts; only admins can record a verified offline payment with a unique reference. Invoice identity is derived from the registered student record, not free form text.
7. The faculty roster and profile rating included sample records in the live UI. The roster now comes from the directory and is scoped; the invented rating was removed.

## Remaining design work

- **Academic calendar and data model:** `ScheduleSlot` stores faculty, room, and course as strings rather than foreign keys. A schedule can outlive or disagree with its faculty or room record. A future migration should add stable IDs after reconciling existing rows.
- **Directory consistency:** `RegisteredPerson` and `User` duplicate identity and enrollment fields. Administrative edits should use one transaction and a single update service throughout the user module. Long term, the activated account should reference the directory record rather than copy its academic fields.
- **Financial ledger:** The current offline flow settles an invoice in one payment. Installments, reversals, and reconciliation require a separate immutable `FeePayment` table and an admin correction workflow. Do not present the current receipt as bank verification; it records an administrator's attestation and reference.
- **Admissions evidence:** Public applications collect self-reported scores. There is no document upload, email verification, offer letter, or conversion to a 12 digit enrolled directory ID. Approval is an admin review status only; it does not create a portal account.
- **Catalog:** The degree catalog details are static frontend content. The managed department curriculum is in PostgreSQL. A catalog administration model is needed before treating marketing descriptions, annual fees, and accreditation as live records.
- **Read scale:** The bootstrap endpoint reads entire module lists. Add pagination and focused queries before a large campus rollout. In-memory rate limiting is suitable for one server; multiple instances need a shared store.
- **Schema ownership:** Older modules still contain runtime `ensure*Schema` DDL helpers. Their changes should move fully into versioned migrations after production drift has been reconciled.
- **Operational controls:** Add scheduled backups with restore drills, audit retention, and service monitoring. The release pipeline applies migrations and runs a PostgreSQL smoke flow before packaging a production image.

The access rules follow OWASP's guidance to deny by default and validate permission on each request: <https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html>. Session revocation follows the server side invalidation guidance: <https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html>. Production schema changes use committed migrations and `prisma migrate deploy`: <https://www.prisma.io/docs/orm/prisma-migrate/workflows/deploying-database-changes>.
