ALTER TABLE "DepartmentSubject" ADD COLUMN "facultyPersonId" TEXT;
CREATE INDEX "DepartmentSubject_facultyPersonId_idx" ON "DepartmentSubject"("facultyPersonId");
ALTER TABLE "DepartmentSubject" ADD CONSTRAINT "DepartmentSubject_facultyPersonId_fkey" FOREIGN KEY ("facultyPersonId") REFERENCES "RegisteredPerson"("id") ON DELETE SET NULL ON UPDATE CASCADE;
