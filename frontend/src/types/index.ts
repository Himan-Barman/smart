// ==================== TYPES ====================

export type UserRole = 'admin' | 'teacher' | 'student';

export interface RegisteredPerson {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  enrollmentNo?: string; // students
  employeeId?: string;   // teachers
  semester?: number;     // students
  course?: string;       // students
  subjects?: string[];   // teachers
  phone?: string;
  isVerified?: boolean;  // true when user has signed up
  createdAt?: string;    // registration timestamp
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  enrollmentNo?: string;
  employeeId?: string;
  semester?: number;
  course?: string;
  subjects?: string[];
  phone?: string;
  bio?: string;
  officeLocation?: string;
  createdAt: string;
}

export type AuthStep = 'loading' | 'restore_error' | 'landing' | 'apply' | 'login' | 'signup' | 'otp' | 'password' | 'authenticated';

export interface Notice {
  id: string;
  title: string;
  content: string;
  category: 'academic' | 'event' | 'urgent' | 'general';
  author: string;
  authorId?: string;
  date: string;
  pinned: boolean;
  targetRole?: 'all' | 'admin' | 'teacher' | 'student';
  targetDepartment?: string;
  targetSemester?: number;
  targetCourse?: string;
  targetLabel?: string;
}

export interface Feedback {
  id: string;
  type: 'course' | 'faculty' | 'infrastructure' | 'general';
  subject: string;
  message: string;
  rating: number;
  anonymous: boolean;
  date: string;
  status: 'pending' | 'reviewed' | 'resolved';
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  level: 'beginner' | 'intermediate' | 'advanced';
}

export interface Internship {
  id: string;
  title: string;
  company: string;
  location: string;
  duration: string;
  skills: string[];
  stipend: string;
  deadline: string;
  description: string;
  type: 'remote' | 'onsite' | 'hybrid';
}

export interface Room {
  id: string;
  name: string;
  type: 'classroom' | 'lab' | 'seminar_hall' | 'auditorium';
  capacity: number;
  floor: number;
  building: string;
  amenities: string[];
  available: boolean;
}

export type RoomPayload = Omit<Room, 'id'>;

export interface Booking {
  id: string;
  roomId: string;
  roomName: string;
  bookedBy: string;
  bookedById?: string;
  date: string;
  startTime: string;
  endTime: string;
  purpose: string;
  status: 'confirmed' | 'pending' | 'cancelled';
  targetRole?: 'all' | 'admin' | 'teacher' | 'student';
  targetDepartment?: string;
  targetSemester?: number;
  targetCourse?: string;
  targetLabel?: string;
}

export interface Grievance {
  id: string;
  type: 'academic' | 'infrastructure' | 'administrative' | 'harassment' | 'other';
  subject: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'submitted' | 'in_progress' | 'resolved' | 'rejected';
  submittedBy: string;
  submitterRole: 'student' | 'teacher' | 'admin';
  assignedTo: 'teacher' | 'admin';
  date: string;
  resolution?: string;
}

export interface AttendanceSession {
  id: string;
  courseName: string;
  courseCode: string;
  faculty: string;
  facultyId?: string;
  department: string;
  semester?: number;
  course?: string;
  section?: string;
  mode: 'qr' | 'manual' | 'hybrid';
  date: string;
  startTime: string;
  duration: number;
  currentQR?: string;
  qrExpiresAt?: string;
  qrIntervalSeconds?: number;
  qrHistory?: string[];
  attendees: AttendanceRecord[];
  isActive: boolean;
  scheduleId?: string;
  room?: string;
  endedAt?: string;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  studentName: string;
  timestamp: string;
  qrCode?: string;
  verified: boolean;
  status: 'present' | 'absent';
  mode: 'qr' | 'manual';
  department?: string;
  academicYear?: string;
  year?: number;
  semester?: number;
  course?: string;
  subjectName?: string;
  courseCode?: string;
  facultyId?: string;
  facultyName?: string;
  room?: string;
  scheduleId?: string;
  markedById?: string;
  markedAt: string;
}

export interface AttendanceRosterStudent {
  id: string;
  name: string;
  email: string;
  department: string;
  enrollmentNo?: string | null;
  semester?: number | null;
  course?: string | null;
  hasAccount: boolean;
}

export interface AttendanceStartPayload {
  scheduleId?: string;
  mode?: 'qr' | 'manual' | 'hybrid';
  qrIntervalSeconds?: number;
  courseName?: string;
  courseCode?: string;
  faculty?: string;
  facultyId?: string;
  room?: string;
  department?: string;
  semester?: number;
  course?: string;
  section?: string;
}

// ===== SCHEDULE / ROUTINE =====
export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';

export interface ScheduleSlot {
  id: string;
  day: DayOfWeek;
  startTime: string;     // e.g. "09:00"
  endTime: string;       // e.g. "10:00"
  subject: string;
  courseCode: string;
  faculty: string;
  facultyId: string;
  room: string;
  type: 'lecture' | 'lab' | 'tutorial' | 'seminar';
  department: string;
  semester: number;
  course: string;        // e.g. "B.Tech CSE"
  section?: string;
}

// ===== DEPARTMENTS =====
export interface DepartmentSubject {
  id: string;
  name: string;
  code: string;
  credits: number;
  type: 'core' | 'elective' | 'lab' | 'project';
  facultyPersonId?: string | null;
  facultyName?: string | null;
}

export interface DepartmentSemester {
  semester: number;
  subjects: DepartmentSubject[];
}

export interface Department {
  id: string;
  name: string;
  code: string;           // e.g. "CSE", "ECE"
  course: string;         // e.g. "B.Tech CSE"
  overview?: string;
  eligibility?: string;
  totalSemesters: number;
  hod: string;
  semesters: DepartmentSemester[];
}

export type DepartmentPayload = Omit<Department, 'id' | 'semesters'> & {
  semesters?: Array<{
    semester: number;
    subjects: Array<Omit<DepartmentSubject, 'id'> & { id?: string }>;
  }>;
};

// ===== ACADEMIC OPERATIONS (ASSIGNMENTS, EXAMS, RESULTS, FEES, ADMISSIONS) =====
export interface AssignmentSubmission {
  studentId: string;
  studentName: string;
  enrollmentNo: string;
  status: 'pending' | 'submitted' | 'graded' | 'late';
  submittedAt?: string;
  submissionNote?: string;
  marksObtained?: number;
  feedback?: string;
}

export interface Assignment {
  id: string;
  courseCode: string;
  courseName: string;
  department: string;
  semester: number;
  title: string;
  description: string;
  dueDate: string;
  maxMarks: number;
  facultyName: string;
  facultyId: string;
  status: 'active' | 'closed';
  submissions: AssignmentSubmission[];
}

export interface ExamScheduleItem {
  id: string;
  courseCode: string;
  courseName: string;
  department: string;
  semester: number;
  examType: 'Mid-Semester' | 'End-Semester' | 'Practical';
  date: string;
  startTime: string;
  endTime: string;
  room: string;
  invigilator: string;
  status: 'scheduled' | 'completed' | 'evaluation_pending';
}

export interface StudentMarkRecord {
  id: string;
  studentId: string;
  studentName: string;
  enrollmentNo: string;
  department: string;
  semester: number;
  courseCode: string;
  courseName: string;
  credits: number;
  internalMarks: number;
  externalMarks: number;
  totalMarks: number;
  grade: string;
  gradePoints: number;
  status: 'published' | 'draft';
}

export interface FeeRecord {
  id: string;
  studentId: string;
  studentName: string;
  enrollmentNo: string;
  department: string;
  course: string;
  semester: number;
  term: string;
  tuitionFee: number;
  labFee: number;
  examFee: number;
  libraryFee: number;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  paidDate?: string;
  receiptNo?: string;
  paymentReference?: string;
  status: 'paid' | 'pending' | 'overdue' | 'partial';
}

export interface AdmissionApplication {
  id: string;
  applicationNo: string;
  applicantName: string;
  email: string;
  phone: string;
  program: string;
  department: string;
  entranceScore: number;
  boardPercent: number;
  appliedDate: string;
  category: string;
  status: 'pending' | 'approved' | 'waitlisted' | 'rejected';
  notes?: string;
}

export interface SystemActivity {
  id: string;
  actor: string;
  actorRole: UserRole;
  action: string;
  module: string;
  timestamp: string;
  severity: 'info' | 'success' | 'warning' | 'danger';
}

export type PageType =
  | 'dashboard'
  | 'notices'
  | 'feedback'
  | 'skills'
  | 'rooms'
  | 'grievances'
  | 'attendance'
  | 'academics'
  | 'fees'
  | 'admissions'
  | 'admin_upload'
  | 'schedule'
  | 'departments'
  | 'department_detail'
  | 'course_detail'
  | 'profile'
  | 'notifications';
