import { HttpError } from "./errors.js";
import { departmentsMatch, type DepartmentIdentity } from './department-matching.js';

type Actor = { userId: string; role: "admin" | "teacher" | "student"; department: string };
type GrievanceScope = { submitterId: string | null; assignedTo: string; department: string };

export function assertGrievanceUpdate(
  actor: Actor,
  grievance: GrievanceScope,
  changes: object,
  departments: DepartmentIdentity[],
): void {
  const owner = grievance.submitterId === actor.userId;
  const reviewer =
    actor.role === "admin" ||
    (actor.role === "teacher" && grievance.assignedTo === "TEACHER" &&
      departmentsMatch(departments, actor.department, grievance.department));
  if (!owner && !reviewer)
    throw new HttpError(403, "Not allowed to update this grievance");
  if (
    !reviewer &&
    ["status", "resolution", "assignedTo"].some((key) => key in changes)
  ) {
    throw new HttpError(
      403,
      "Only the assigned reviewer can change the resolution or status",
    );
  }
  if (
    !owner &&
    actor.role !== "admin" &&
    ["subject", "description", "type"].some((key) => key in changes)
  ) {
    throw new HttpError(
      403,
      "Only the submitter can edit the grievance details",
    );
  }
}
