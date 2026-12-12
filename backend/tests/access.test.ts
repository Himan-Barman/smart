import { test } from "node:test";
import assert from "node:assert/strict";
import { assertGrievanceUpdate } from "../src/lib/grievance-access.js";
import { isOriginAllowed } from "../src/lib/cors-policy.js";
import { HttpError } from "../src/lib/errors.js";

const departments = [{ name: 'Computer Science', code: 'CSE', course: 'B.Tech CSE' }, { name: 'Electronics', code: 'ECE', course: 'B.Tech ECE' }];
const record = { submitterId: "student-1", assignedTo: "ADMIN", department: 'Computer Science' };
const forbidden = (action: () => void) =>
  assert.throws(
    action,
    (err: unknown) => err instanceof HttpError && err.status === 403,
  );

test("a submitter can correct details but cannot resolve or reassign their grievance", () => {
  const student = { userId: "student-1", role: "student" as const, department: 'Computer Science' };
  assert.doesNotThrow(() =>
    assertGrievanceUpdate(student, record, {
      description: "Corrected details",
    }, departments),
  );
  for (const change of [
    { status: "resolved" },
    { resolution: null },
    { assignedTo: "teacher" },
  ]) {
    forbidden(() => assertGrievanceUpdate(student, record, change, departments));
  }
});
test("unrelated students and faculty cannot update an admin-assigned grievance", () => {
  forbidden(() =>
    assertGrievanceUpdate({ userId: "student-2", role: "student", department: 'Computer Science' }, record, {
      description: "Changed",
    }, departments),
  );
  forbidden(() =>
    assertGrievanceUpdate({ userId: "faculty-1", role: "teacher", department: 'Computer Science' }, record, {
      status: "resolved",
    }, departments),
  );
});
test("assigned faculty can resolve a grievance but cannot rewrite the complaint", () => {
  const teacher = { userId: "faculty-1", role: "teacher" as const, department: 'CSE' };
  const assigned = { ...record, assignedTo: "TEACHER" };
  assert.doesNotThrow(() =>
    assertGrievanceUpdate(teacher, assigned, {
      status: "resolved",
      resolution: "Addressed",
    }, departments),
  );
  forbidden(() =>
    assertGrievanceUpdate(teacher, assigned, { description: "Changed" }, departments),
  );
  forbidden(() => assertGrievanceUpdate({ ...teacher, department: 'ECE' }, assigned, { status: 'resolved' }, departments));
});
test("administrators can manage grievances", () => {
  assert.doesNotThrow(() =>
    assertGrievanceUpdate({ userId: "admin-1", role: "admin", department: 'Administration' }, record, {
      status: "resolved",
    }, departments),
  );
});
test("production wildcard never authorizes an arbitrary credentialed origin", () => {
  assert.equal(
    isOriginAllowed(
      "https://untrusted.example",
      "https://campus.example",
      ["*"],
      true,
    ),
    false,
  );
  assert.equal(
    isOriginAllowed(
      "https://campus.example",
      "https://campus.example",
      ["*"],
      true,
    ),
    true,
  );
  assert.equal(
    isOriginAllowed(
      "https://portal.example",
      "https://api.example",
      ["https://portal.example"],
      true,
    ),
    true,
  );
  assert.equal(
    isOriginAllowed(undefined, "https://api.example", [], true),
    true,
  );
});
test("development can explicitly permit local cross-origin previews", () => {
  assert.equal(
    isOriginAllowed(
      "http://localhost:5173",
      "http://localhost:4000",
      ["*"],
      false,
    ),
    true,
  );
  assert.equal(
    isOriginAllowed(
      "http://localhost:5173",
      "http://localhost:4000",
      [],
      false,
    ),
    false,
  );
});
