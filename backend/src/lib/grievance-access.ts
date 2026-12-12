import { HttpError } from "./errors.js";

type Actor = { userId: string; role: "admin" | "teacher" | "student" };
type GrievanceScope = { submitterId: string | null; assignedTo: string };

export function assertGrievanceUpdate(
  actor: Actor,
  grievance: GrievanceScope,
  changes: object,
): void {
  const owner = grievance.submitterId === actor.userId;
  const reviewer =
    actor.role === "admin" ||
    (actor.role === "teacher" && grievance.assignedTo === "TEACHER");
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
