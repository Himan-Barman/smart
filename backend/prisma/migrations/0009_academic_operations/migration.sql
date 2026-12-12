-- AlterTable
ALTER TABLE "OtpCode" ADD COLUMN     "attempts" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Grievance" ADD COLUMN     "department" TEXT NOT NULL DEFAULT '';

-- Scope existing complaints to the submitter's managed department where possible.
UPDATE "Grievance" AS grievance
SET "department" = person."department"
FROM "User" AS person
WHERE grievance."submitterId" = person."id" AND grievance."department" = '';

-- CreateTable
CREATE TABLE "AcademicAssignment" (
    "id" TEXT NOT NULL,
    "courseCode" TEXT NOT NULL,
    "courseName" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "semester" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "maxMarks" INTEGER NOT NULL,
    "facultyId" TEXT NOT NULL,
    "facultyName" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicSubmission" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "enrollmentNo" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submissionNote" TEXT NOT NULL,
    "marksObtained" INTEGER,
    "feedback" TEXT,
    "gradedAt" TIMESTAMP(3),

    CONSTRAINT "AcademicSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicExam" (
    "id" TEXT NOT NULL,
    "courseCode" TEXT NOT NULL,
    "courseName" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "semester" INTEGER NOT NULL,
    "examType" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "room" TEXT NOT NULL,
    "invigilator" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicExam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicMark" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "enrollmentNo" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "semester" INTEGER NOT NULL,
    "courseCode" TEXT NOT NULL,
    "courseName" TEXT NOT NULL,
    "credits" INTEGER NOT NULL,
    "internalMarks" INTEGER NOT NULL DEFAULT 0,
    "externalMarks" INTEGER NOT NULL DEFAULT 0,
    "totalMarks" INTEGER NOT NULL DEFAULT 0,
    "grade" TEXT NOT NULL DEFAULT 'F',
    "gradePoints" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "academicYear" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicMark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeeInvoice" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "enrollmentNo" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "course" TEXT NOT NULL,
    "semester" INTEGER NOT NULL,
    "term" TEXT NOT NULL,
    "tuitionFee" INTEGER NOT NULL,
    "labFee" INTEGER NOT NULL,
    "examFee" INTEGER NOT NULL,
    "libraryFee" INTEGER NOT NULL,
    "totalAmount" INTEGER NOT NULL,
    "paidAmount" INTEGER NOT NULL DEFAULT 0,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "paidDate" TIMESTAMP(3),
    "receiptNo" TEXT,
    "paymentReference" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeeInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdmissionApplication" (
    "id" TEXT NOT NULL,
    "applicationNo" TEXT NOT NULL,
    "applicantName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "program" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "entranceScore" DOUBLE PRECISION NOT NULL,
    "boardPercent" DOUBLE PRECISION NOT NULL,
    "appliedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "category" TEXT NOT NULL,
    "intakeYear" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdmissionApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditEvent" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "actorName" TEXT NOT NULL,
    "actorRole" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AcademicAssignment_department_semester_idx" ON "AcademicAssignment"("department", "semester");

-- CreateIndex
CREATE INDEX "AcademicAssignment_facultyId_idx" ON "AcademicAssignment"("facultyId");

-- CreateIndex
CREATE INDEX "AcademicAssignment_dueDate_idx" ON "AcademicAssignment"("dueDate");

-- CreateIndex
CREATE INDEX "AcademicSubmission_studentId_idx" ON "AcademicSubmission"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicSubmission_assignmentId_studentId_key" ON "AcademicSubmission"("assignmentId", "studentId");

-- CreateIndex
CREATE INDEX "AcademicExam_department_semester_date_idx" ON "AcademicExam"("department", "semester", "date");

-- CreateIndex
CREATE INDEX "AcademicExam_courseCode_idx" ON "AcademicExam"("courseCode");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicExam_courseCode_department_semester_examType_date_key" ON "AcademicExam"("courseCode", "department", "semester", "examType", "date");

-- CreateIndex
CREATE INDEX "AcademicMark_department_semester_academicYear_idx" ON "AcademicMark"("department", "semester", "academicYear");

-- CreateIndex
CREATE INDEX "AcademicMark_studentId_status_idx" ON "AcademicMark"("studentId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicMark_studentId_courseCode_academicYear_key" ON "AcademicMark"("studentId", "courseCode", "academicYear");

-- CreateIndex
CREATE UNIQUE INDEX "FeeInvoice_receiptNo_key" ON "FeeInvoice"("receiptNo");

-- CreateIndex
CREATE UNIQUE INDEX "FeeInvoice_paymentReference_key" ON "FeeInvoice"("paymentReference");

-- CreateIndex
CREATE INDEX "FeeInvoice_studentId_status_idx" ON "FeeInvoice"("studentId", "status");

-- CreateIndex
CREATE INDEX "FeeInvoice_department_dueDate_idx" ON "FeeInvoice"("department", "dueDate");

-- CreateIndex
CREATE UNIQUE INDEX "FeeInvoice_studentId_term_key" ON "FeeInvoice"("studentId", "term");

-- CreateIndex
CREATE UNIQUE INDEX "AdmissionApplication_applicationNo_key" ON "AdmissionApplication"("applicationNo");

-- CreateIndex
CREATE INDEX "AdmissionApplication_status_appliedDate_idx" ON "AdmissionApplication"("status", "appliedDate");

-- CreateIndex
CREATE INDEX "AdmissionApplication_email_idx" ON "AdmissionApplication"("email");

-- CreateIndex
CREATE UNIQUE INDEX "AdmissionApplication_email_program_intakeYear_key" ON "AdmissionApplication"("email", "program", "intakeYear");

-- CreateIndex
CREATE INDEX "AuditEvent_createdAt_idx" ON "AuditEvent"("createdAt");

-- CreateIndex
CREATE INDEX "AuditEvent_actorId_idx" ON "AuditEvent"("actorId");

-- AddForeignKey
ALTER TABLE "AcademicAssignment" ADD CONSTRAINT "AcademicAssignment_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicSubmission" ADD CONSTRAINT "AcademicSubmission_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "AcademicAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicSubmission" ADD CONSTRAINT "AcademicSubmission_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicMark" ADD CONSTRAINT "AcademicMark_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "RegisteredPerson"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeeInvoice" ADD CONSTRAINT "FeeInvoice_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "RegisteredPerson"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
