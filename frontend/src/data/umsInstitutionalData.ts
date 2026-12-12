import type {
  AdmissionApplication,
  Assignment,
  AttendanceRosterStudent,
  AttendanceSession,
  Booking,
  Department,
  ExamScheduleItem,
  Feedback,
  FeeRecord,
  Grievance,
  Internship,
  Notice,
  RegisteredPerson,
  Room,
  ScheduleSlot,
  Skill,
  StudentMarkRecord,
  SystemActivity,
  User,
  UserRole,
} from '../types';
import type { BootstrapResponse } from '../api/types';

export const DEMO_USERS: Record<UserRole, User> = {
  admin: {
    id: 'ADMIN001',
    name: 'Dr. Arvind Mehta',
    email: 'admin@technoindiaeducation.com',
    role: 'admin',
    department: 'University Administration',
    employeeId: 'ADM2020001',
    phone: '+91 98300 10001',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  teacher: {
    id: 'TCH001',
    name: 'Dr. Rajesh Kumar',
    email: 'rajesh.k@technoindiaeducation.com',
    role: 'teacher',
    department: 'Computer Science',
    employeeId: 'EMP001',
    subjects: ['Data Structures', 'Algorithms', 'Database Systems'],
    phone: '+91 98765 00001',
    createdAt: '2026-01-02T00:00:00.000Z',
  },
  student: {
    id: 'STU001',
    name: 'Rahul Sharma',
    email: 'rahul@technoindiaeducation.com',
    role: 'student',
    department: 'Computer Science',
    enrollmentNo: 'CS2024001',
    semester: 4,
    course: 'B.Tech CSE',
    phone: '+91 98765 43210',
    createdAt: '2026-01-03T00:00:00.000Z',
  },
};

export const DEMO_REGISTERED_PERSONS: RegisteredPerson[] = [
  {
    id: 'STU001',
    name: 'Rahul Sharma',
    email: 'rahul@technoindiaeducation.com',
    role: 'student',
    department: 'Computer Science',
    enrollmentNo: 'CS2024001',
    semester: 4,
    course: 'B.Tech CSE',
    phone: '+91 98765 43210',
    isVerified: true,
    createdAt: '2026-01-03T00:00:00.000Z',
  },
  {
    id: 'STU002',
    name: 'Priya Patel',
    email: 'priya@technoindiaeducation.com',
    role: 'student',
    department: 'Computer Science',
    enrollmentNo: 'CS2024002',
    semester: 4,
    course: 'B.Tech CSE',
    phone: '+91 98765 43211',
    isVerified: true,
    createdAt: '2026-01-04T00:00:00.000Z',
  },
  {
    id: 'STU003',
    name: 'Amit Kumar',
    email: 'amit@technoindiaeducation.com',
    role: 'student',
    department: 'Electronics',
    enrollmentNo: 'EC2024001',
    semester: 6,
    course: 'B.Tech ECE',
    phone: '+91 98765 43212',
    isVerified: false,
    createdAt: '2026-01-06T00:00:00.000Z',
  },
  {
    id: 'STU004',
    name: 'Neha Gupta',
    email: 'neha@technoindiaeducation.com',
    role: 'student',
    department: 'Mechanical',
    enrollmentNo: 'ME2024001',
    semester: 2,
    course: 'B.Tech ME',
    phone: '+91 98765 43213',
    isVerified: true,
    createdAt: '2026-01-08T00:00:00.000Z',
  },
  {
    id: 'STU005',
    name: 'Ankit Singh',
    email: 'ankit@technoindiaeducation.com',
    role: 'student',
    department: 'Computer Science',
    enrollmentNo: 'CS2024003',
    semester: 4,
    course: 'B.Tech CSE',
    phone: '+91 98765 43214',
    isVerified: true,
    createdAt: '2026-01-10T00:00:00.000Z',
  },
  {
    id: 'STU006',
    name: 'Sneha Chatterjee',
    email: 'sneha.c@technoindiaeducation.com',
    role: 'student',
    department: 'Computer Science',
    enrollmentNo: 'CS2024004',
    semester: 4,
    course: 'B.Tech CSE',
    phone: '+91 98765 43215',
    isVerified: false,
    createdAt: '2026-11-26T00:00:00.000Z',
  },
  {
    id: 'TCH001',
    name: 'Dr. Rajesh Kumar',
    email: 'rajesh.k@technoindiaeducation.com',
    role: 'teacher',
    department: 'Computer Science',
    employeeId: 'EMP001',
    subjects: ['Data Structures', 'Algorithms'],
    phone: '+91 98765 00001',
    isVerified: true,
    createdAt: '2026-01-02T00:00:00.000Z',
  },
  {
    id: 'TCH002',
    name: 'Prof. Meena Iyer',
    email: 'meena.i@technoindiaeducation.com',
    role: 'teacher',
    department: 'Computer Science',
    employeeId: 'EMP002',
    subjects: ['Machine Learning', 'Artificial Intelligence'],
    phone: '+91 98765 00002',
    isVerified: true,
    createdAt: '2026-01-02T00:00:00.000Z',
  },
  {
    id: 'TCH003',
    name: 'Dr. Sanjay Verma',
    email: 'sanjay.v@technoindiaeducation.com',
    role: 'teacher',
    department: 'Electronics',
    employeeId: 'EMP003',
    subjects: ['Digital Electronics', 'Signals & Systems'],
    phone: '+91 98765 00003',
    isVerified: false,
    createdAt: '2026-11-25T00:00:00.000Z',
  },
];

export const DEMO_DEPARTMENTS: Department[] = [
  {
    id: 'DEPT01',
    name: 'Computer Science',
    code: 'CSE',
    course: 'B.Tech CSE',
    totalSemesters: 8,
    hod: 'Dr. Rajesh Kumar',
    semesters: [
      {
        semester: 1,
        subjects: [
          { id: 'CS101', name: 'Programming in C', code: 'CS101', credits: 4, type: 'core' },
          { id: 'CS102', name: 'Digital Logic', code: 'CS102', credits: 3, type: 'core' },
          { id: 'CS101L', name: 'C Programming Lab', code: 'CS101L', credits: 2, type: 'lab' },
        ],
      },
      {
        semester: 4,
        subjects: [
          { id: 'CS301', name: 'Data Structures', code: 'CS301', credits: 4, type: 'core' },
          { id: 'CS302', name: 'Algorithms', code: 'CS302', credits: 4, type: 'core' },
          { id: 'CS301L', name: 'DSA Lab', code: 'CS301L', credits: 2, type: 'lab' },
          { id: 'CS402', name: 'Machine Learning', code: 'CS402', credits: 3, type: 'elective' },
          { id: 'CS403', name: 'Artificial Intelligence', code: 'CS403', credits: 3, type: 'elective' },
          { id: 'CS499', name: 'Technical Seminar', code: 'CS499', credits: 1, type: 'project' },
        ],
      },
    ],
  },
  {
    id: 'DEPT02',
    name: 'Electronics',
    code: 'ECE',
    course: 'B.Tech ECE',
    totalSemesters: 8,
    hod: 'Dr. Sanjay Verma',
    semesters: [
      {
        semester: 6,
        subjects: [
          { id: 'EC201', name: 'Digital Electronics', code: 'EC201', credits: 4, type: 'core' },
          { id: 'EC202', name: 'Signals & Systems', code: 'EC202', credits: 4, type: 'core' },
          { id: 'EC201L', name: 'Digital Electronics Lab', code: 'EC201L', credits: 2, type: 'lab' },
        ],
      },
    ],
  },
  {
    id: 'DEPT03',
    name: 'Mechanical Engineering',
    code: 'ME',
    course: 'B.Tech ME',
    totalSemesters: 8,
    hod: 'Dr. Vikram Chatterjee',
    semesters: [
      {
        semester: 2,
        subjects: [
          { id: 'ME102', name: 'Engineering Mechanics', code: 'ME102', credits: 4, type: 'core' },
          { id: 'ME104', name: 'Thermodynamics', code: 'ME104', credits: 4, type: 'core' },
          { id: 'ME102L', name: 'CAD Workshop', code: 'ME102L', credits: 2, type: 'lab' },
        ],
      },
    ],
  },
];

export const DEMO_SCHEDULE: ScheduleSlot[] = [
  { id: 'SCH01', day: 'Monday', startTime: '09:00', endTime: '10:00', subject: 'Data Structures', courseCode: 'CS301', faculty: 'Dr. Rajesh Kumar', facultyId: 'TCH001', room: 'LH-A101', type: 'lecture', department: 'Computer Science', semester: 4, course: 'B.Tech CSE' },
  { id: 'SCH02', day: 'Monday', startTime: '10:15', endTime: '11:15', subject: 'Machine Learning', courseCode: 'CS402', faculty: 'Prof. Meena Iyer', facultyId: 'TCH002', room: 'LH-A102', type: 'lecture', department: 'Computer Science', semester: 4, course: 'B.Tech CSE' },
  { id: 'SCH03', day: 'Monday', startTime: '11:30', endTime: '13:00', subject: 'DSA Lab', courseCode: 'CS301L', faculty: 'Dr. Rajesh Kumar', facultyId: 'TCH001', room: 'Lab-C1', type: 'lab', department: 'Computer Science', semester: 4, course: 'B.Tech CSE' },
  { id: 'SCH04', day: 'Tuesday', startTime: '09:00', endTime: '10:00', subject: 'Algorithms', courseCode: 'CS302', faculty: 'Dr. Rajesh Kumar', facultyId: 'TCH001', room: 'LH-A101', type: 'lecture', department: 'Computer Science', semester: 4, course: 'B.Tech CSE' },
  { id: 'SCH05', day: 'Tuesday', startTime: '10:15', endTime: '11:15', subject: 'Artificial Intelligence', courseCode: 'CS403', faculty: 'Prof. Meena Iyer', facultyId: 'TCH002', room: 'LH-A103', type: 'lecture', department: 'Computer Science', semester: 4, course: 'B.Tech CSE' },
  { id: 'SCH06', day: 'Wednesday', startTime: '09:00', endTime: '10:00', subject: 'Data Structures', courseCode: 'CS301', faculty: 'Dr. Rajesh Kumar', facultyId: 'TCH001', room: 'LH-A101', type: 'lecture', department: 'Computer Science', semester: 4, course: 'B.Tech CSE' },
  { id: 'SCH07', day: 'Wednesday', startTime: '11:30', endTime: '12:30', subject: 'Digital Electronics', courseCode: 'EC201', faculty: 'Dr. Sanjay Verma', facultyId: 'TCH003', room: 'LH-B201', type: 'lecture', department: 'Electronics', semester: 6, course: 'B.Tech ECE' },
  { id: 'SCH08', day: 'Thursday', startTime: '09:00', endTime: '10:00', subject: 'Algorithms', courseCode: 'CS302', faculty: 'Dr. Rajesh Kumar', facultyId: 'TCH001', room: 'LH-A101', type: 'lecture', department: 'Computer Science', semester: 4, course: 'B.Tech CSE' },
  { id: 'SCH09', day: 'Thursday', startTime: '14:00', endTime: '15:30', subject: 'DSA Tutorial', courseCode: 'CS301T', faculty: 'Dr. Rajesh Kumar', facultyId: 'TCH001', room: 'LH-A104', type: 'tutorial', department: 'Computer Science', semester: 4, course: 'B.Tech CSE' },
  { id: 'SCH10', day: 'Friday', startTime: '09:00', endTime: '10:00', subject: 'Artificial Intelligence', courseCode: 'CS403', faculty: 'Prof. Meena Iyer', facultyId: 'TCH002', room: 'LH-A103', type: 'lecture', department: 'Computer Science', semester: 4, course: 'B.Tech CSE' },
  { id: 'SCH11', day: 'Saturday', startTime: '10:00', endTime: '11:00', subject: 'Technical Seminar', courseCode: 'CS499', faculty: 'Prof. Meena Iyer', facultyId: 'TCH002', room: 'Seminar Hall', type: 'seminar', department: 'Computer Science', semester: 4, course: 'B.Tech CSE' },
];

export const DEMO_NOTICES: Notice[] = [
  {
    id: 'n1',
    title: 'End-Semester Examination Schedule Published',
    content: 'The Controller of Examinations has released the Odd Semester 2026-27 examination timetable. Students must verify hall tickets and settle pending dues by December 5.',
    category: 'academic',
    author: 'Office of Registrar',
    date: '2026-11-28',
    pinned: true,
    targetRole: 'all',
    targetLabel: 'All University Members',
  },
  {
    id: 'n2',
    title: 'CS301 Data Structures Practical Assessment',
    content: 'Lab evaluation for B.Tech CSE Semester 4 will be held in Computer Lab B-201. Bring signed lab record books.',
    category: 'urgent',
    author: 'Dr. Rajesh Kumar',
    date: '2026-11-27',
    pinned: true,
    targetRole: 'student',
    targetDepartment: 'Computer Science',
    targetSemester: 4,
    targetLabel: 'Students • Computer Science • Sem 4',
  },
  {
    id: 'n3',
    title: 'Faculty Grading & Internal Marks Deadline',
    content: 'All faculty members are requested to finalize and publish internal assessment marks for Odd Semester courses before December 4, 17:00 IST.',
    category: 'academic',
    author: 'Academic Dean',
    date: '2026-11-26',
    pinned: false,
    targetRole: 'teacher',
    targetLabel: 'Faculty Members',
  },
  {
    id: 'n4',
    title: 'Annual Research & Innovation Colloquium 2026',
    content: 'Departmental project showcases and keynote lectures will take place at the Main Auditorium on December 12.',
    category: 'event',
    author: 'Dean of Research',
    date: '2026-11-24',
    pinned: false,
    targetRole: 'all',
    targetLabel: 'All University Members',
  },
];

export const DEMO_ROOMS: Room[] = [
  { id: 'r1', name: 'Lecture Hall A-101', type: 'classroom', capacity: 120, floor: 1, building: 'Block A', amenities: ['Projector', 'AC', 'Smart Board', 'WiFi'], available: true },
  { id: 'r2', name: 'Computer Lab B-201', type: 'lab', capacity: 60, floor: 2, building: 'Block B', amenities: ['Computer Systems', 'Projector', 'AC', 'WiFi'], available: true },
  { id: 'r3', name: 'Seminar Hall C-301', type: 'seminar_hall', capacity: 200, floor: 3, building: 'Block C', amenities: ['Projector', 'Audio System', 'AC', 'WiFi'], available: true },
  { id: 'r4', name: 'AI Research Lab D-102', type: 'lab', capacity: 30, floor: 1, building: 'Block D', amenities: ['Computer Systems', 'AC', 'Whiteboard'], available: true },
  { id: 'r5', name: 'Main Auditorium', type: 'auditorium', capacity: 500, floor: 0, building: 'Main Block', amenities: ['Audio System', 'Projector', 'AC'], available: true },
  { id: 'r6', name: 'Electronics Lab B-303', type: 'lab', capacity: 40, floor: 3, building: 'Block B', amenities: ['AC', 'Whiteboard', 'WiFi'], available: false },
];

export const DEMO_BOOKINGS: Booking[] = [
  { id: 'b1', roomId: 'r1', roomName: 'Lecture Hall A-101', bookedBy: 'Dr. Rajesh Kumar', date: '2026-11-30', startTime: '09:00', endTime: '11:00', purpose: 'Data Structures Revision Workshop', status: 'confirmed', targetRole: 'student', targetDepartment: 'Computer Science', targetSemester: 4, targetLabel: 'Students • Computer Science • Sem 4' },
  { id: 'b2', roomId: 'r3', roomName: 'Seminar Hall C-301', bookedBy: 'Prof. Meena Iyer', date: '2026-12-01', startTime: '14:00', endTime: '17:00', purpose: 'Departmental AI Colloquium', status: 'pending', targetRole: 'all', targetLabel: 'All Campus' },
  { id: 'b3', roomId: 'r5', roomName: 'Main Auditorium', bookedBy: 'Academic Committee', date: '2026-12-03', startTime: '10:00', endTime: '13:00', purpose: 'Pre-Placement Orientation Session', status: 'pending', targetRole: 'student', targetLabel: 'Students' },
];

export const DEMO_GRIEVANCES: Grievance[] = [
  { id: 'g1', type: 'infrastructure', subject: 'Projector Calibration in Lecture Hall A-101', description: 'The ceiling projector in A-101 has intermittent HDMI signal dropouts during afternoon lectures.', priority: 'high', status: 'in_progress', submittedBy: 'Rahul Sharma', submitterRole: 'student', assignedTo: 'teacher', date: '2026-11-24', resolution: 'IT support scheduled replacement cable installation.' },
  { id: 'g2', type: 'academic', subject: 'Internal Assessment Marks Verification (CS301)', description: 'Requesting review of Quiz 2 scoring total on the student portal.', priority: 'medium', status: 'submitted', submittedBy: 'Priya Patel', submitterRole: 'student', assignedTo: 'teacher', date: '2026-11-27' },
  { id: 'g3', type: 'administrative', subject: 'Merit Scholarship Disbursement Clarification', description: 'Awaiting final confirmation for Odd Semester merit scholarship tuition adjustment.', priority: 'high', status: 'submitted', submittedBy: 'Ankit Singh', submitterRole: 'student', assignedTo: 'admin', date: '2026-11-25' },
  { id: 'g4', type: 'infrastructure', subject: 'Campus Hostel Block 3 Wi-Fi Upgrade', description: 'Wi-Fi access point bandwidth issue on floors 2 to 4.', priority: 'critical', status: 'resolved', submittedBy: 'Neha Gupta', submitterRole: 'student', assignedTo: 'admin', date: '2026-11-18', resolution: 'Replaced dual-band access points and verified signal across all rooms.' },
];

export const DEMO_FEEDBACKS: Feedback[] = [
  { id: 'f1', type: 'course', subject: 'CS301 — Data Structures & Algorithms', message: 'Structured lecture pace and practical lab exercises make graph algorithms intuitive.', rating: 5, anonymous: false, date: '2026-11-26', status: 'reviewed' },
  { id: 'f2', type: 'infrastructure', subject: 'Computer Lab B-201', message: 'Workstations perform smoothly; adding extra power outlets near row 4 would help.', rating: 4, anonymous: true, date: '2026-11-24', status: 'pending' },
  { id: 'f3', type: 'faculty', subject: 'Dr. Rajesh Kumar — Algorithms', message: 'Clear explanation of dynamic programming recurrence proofs and complexity analysis.', rating: 5, anonymous: false, date: '2026-11-21', status: 'resolved' },
];

export const DEMO_SKILLS: Skill[] = [
  { id: 's1', name: 'Python', category: 'Programming', level: 'advanced' },
  { id: 's2', name: 'React', category: 'Web Development', level: 'intermediate' },
  { id: 's3', name: 'Machine Learning', category: 'AI/ML', level: 'intermediate' },
  { id: 's4', name: 'SQL', category: 'Database', level: 'advanced' },
];

export const DEMO_INTERNSHIPS: Internship[] = [
  { id: 'i1', title: 'Full Stack Developer Intern', company: 'Google', location: 'Bangalore, India', duration: '3 months', skills: ['React', 'TypeScript', 'Node.js'], stipend: 'INR 80,000/month', deadline: '2026-12-20', description: 'Work on Google Cloud Platform dashboards using React and TypeScript. Collaborate with senior engineers on production-grade applications.', type: 'hybrid' },
  { id: 'i2', title: 'ML Research Intern', company: 'Microsoft Research', location: 'Hyderabad, India', duration: '6 months', skills: ['Python', 'Machine Learning', 'PyTorch'], stipend: 'INR 65,000/month', deadline: '2026-12-28', description: 'Research on large language models and applied NLP systems alongside staff scientists.', type: 'onsite' },
  { id: 'i3', title: 'Backend Engineer Intern', company: 'Amazon', location: 'Remote', duration: '4 months', skills: ['Python', 'SQL', 'Docker'], stipend: 'INR 55,000/month', deadline: '2027-01-10', description: 'Design distributed data pipelines, scalable microservices, and reliable cloud APIs.', type: 'remote' },
  { id: 'i4', title: 'Data Analytics Intern', company: 'Flipkart', location: 'Bangalore, India', duration: '3 months', skills: ['Python', 'SQL', 'Machine Learning'], stipend: 'INR 45,000/month', deadline: '2027-01-15', description: 'Analyze customer journey patterns and build recommendation ranking pipelines.', type: 'onsite' },
  { id: 'i5', title: 'UI/UX Design Intern', company: 'Swiggy', location: 'Remote', duration: '2 months', skills: ['Figma', 'React'], stipend: 'INR 35,000/month', deadline: '2027-01-18', description: 'Design high-craft consumer product workflows and interactive front-end prototypes.', type: 'remote' },
  { id: 'i6', title: 'DevOps Engineering Intern', company: 'Razorpay', location: 'Bangalore, India', duration: '3 months', skills: ['Docker', 'Node.js', 'Python'], stipend: 'INR 48,000/month', deadline: '2027-01-22', description: 'Automate CI/CD deployment workflows and manage containerized service reliability.', type: 'hybrid' },
];

export const DEMO_ATTENDANCE_SESSIONS: AttendanceSession[] = [
  {
    id: 'ATT-101',
    courseName: 'Data Structures',
    courseCode: 'CS301',
    faculty: 'Dr. Rajesh Kumar',
    facultyId: 'TCH001',
    department: 'Computer Science',
    semester: 4,
    course: 'B.Tech CSE',
    mode: 'qr',
    date: '2026-11-28',
    startTime: '09:00',
    duration: 55,
    currentQR: 'UMS-CS301-20261128',
    qrHistory: ['UMS-CS301-20261128'],
    isActive: false,
    scheduleId: 'SCH01',
    room: 'LH-A101',
    attendees: [
      { id: 'ar1', sessionId: 'ATT-101', studentId: 'STU001', studentName: 'Rahul Sharma', timestamp: '09:04', verified: true, status: 'present', mode: 'qr', department: 'Computer Science', semester: 4, course: 'B.Tech CSE', subjectName: 'Data Structures', courseCode: 'CS301', markedAt: '2026-11-28T09:04:00.000Z' },
      { id: 'ar2', sessionId: 'ATT-101', studentId: 'STU002', studentName: 'Priya Patel', timestamp: '09:05', verified: true, status: 'present', mode: 'qr', department: 'Computer Science', semester: 4, course: 'B.Tech CSE', subjectName: 'Data Structures', courseCode: 'CS301', markedAt: '2026-11-28T09:05:00.000Z' },
      { id: 'ar3', sessionId: 'ATT-101', studentId: 'STU005', studentName: 'Ankit Singh', timestamp: '09:10', verified: true, status: 'absent', mode: 'manual', department: 'Computer Science', semester: 4, course: 'B.Tech CSE', subjectName: 'Data Structures', courseCode: 'CS301', markedAt: '2026-11-28T09:10:00.000Z' },
    ],
  },
  {
    id: 'ATT-102',
    courseName: 'Algorithms',
    courseCode: 'CS302',
    faculty: 'Dr. Rajesh Kumar',
    facultyId: 'TCH001',
    department: 'Computer Science',
    semester: 4,
    course: 'B.Tech CSE',
    mode: 'manual',
    date: '2026-11-26',
    startTime: '09:00',
    duration: 55,
    currentQR: 'UMS-CS302-20261126',
    qrHistory: ['UMS-CS302-20261126'],
    isActive: false,
    scheduleId: 'SCH04',
    room: 'LH-A101',
    attendees: [
      { id: 'ar4', sessionId: 'ATT-102', studentId: 'STU001', studentName: 'Rahul Sharma', timestamp: '09:03', verified: true, status: 'present', mode: 'manual', department: 'Computer Science', semester: 4, course: 'B.Tech CSE', subjectName: 'Algorithms', courseCode: 'CS302', markedAt: '2026-11-26T09:03:00.000Z' },
      { id: 'ar5', sessionId: 'ATT-102', studentId: 'STU002', studentName: 'Priya Patel', timestamp: '09:03', verified: true, status: 'present', mode: 'manual', department: 'Computer Science', semester: 4, course: 'B.Tech CSE', subjectName: 'Algorithms', courseCode: 'CS302', markedAt: '2026-11-26T09:03:00.000Z' },
      { id: 'ar6', sessionId: 'ATT-102', studentId: 'STU005', studentName: 'Ankit Singh', timestamp: '09:03', verified: true, status: 'present', mode: 'manual', department: 'Computer Science', semester: 4, course: 'B.Tech CSE', subjectName: 'Algorithms', courseCode: 'CS302', markedAt: '2026-11-26T09:03:00.000Z' },
    ],
  },
  {
    id: 'ATT-103',
    courseName: 'Machine Learning',
    courseCode: 'CS402',
    faculty: 'Prof. Meena Iyer',
    facultyId: 'TCH002',
    department: 'Computer Science',
    semester: 4,
    course: 'B.Tech CSE',
    mode: 'qr',
    date: '2026-11-25',
    startTime: '10:15',
    duration: 55,
    currentQR: 'UMS-CS402-20261125',
    qrHistory: ['UMS-CS402-20261125'],
    isActive: false,
    scheduleId: 'SCH02',
    room: 'LH-A102',
    attendees: [
      { id: 'ar7', sessionId: 'ATT-103', studentId: 'STU001', studentName: 'Rahul Sharma', timestamp: '10:18', verified: true, status: 'present', mode: 'qr', department: 'Computer Science', semester: 4, course: 'B.Tech CSE', subjectName: 'Machine Learning', courseCode: 'CS402', markedAt: '2026-11-25T10:18:00.000Z' },
      { id: 'ar8', sessionId: 'ATT-103', studentId: 'STU002', studentName: 'Priya Patel', timestamp: '10:19', verified: true, status: 'present', mode: 'qr', department: 'Computer Science', semester: 4, course: 'B.Tech CSE', subjectName: 'Machine Learning', courseCode: 'CS402', markedAt: '2026-11-25T10:19:00.000Z' },
    ],
  },
  {
    id: 'ATT-104',
    courseName: 'Artificial Intelligence',
    courseCode: 'CS403',
    faculty: 'Prof. Meena Iyer',
    facultyId: 'TCH002',
    department: 'Computer Science',
    semester: 4,
    course: 'B.Tech CSE',
    mode: 'qr',
    date: '2026-11-22',
    startTime: '10:15',
    duration: 55,
    currentQR: 'UMS-CS403-20261122',
    qrHistory: ['UMS-CS403-20261122'],
    isActive: false,
    scheduleId: 'SCH05',
    room: 'LH-A103',
    attendees: [
      { id: 'ar9', sessionId: 'ATT-104', studentId: 'STU001', studentName: 'Rahul Sharma', timestamp: '10:20', verified: true, status: 'absent', mode: 'manual', department: 'Computer Science', semester: 4, course: 'B.Tech CSE', subjectName: 'Artificial Intelligence', courseCode: 'CS403', markedAt: '2026-11-22T10:20:00.000Z' },
      { id: 'ar10', sessionId: 'ATT-104', studentId: 'STU002', studentName: 'Priya Patel', timestamp: '10:17', verified: true, status: 'present', mode: 'qr', department: 'Computer Science', semester: 4, course: 'B.Tech CSE', subjectName: 'Artificial Intelligence', courseCode: 'CS403', markedAt: '2026-11-22T10:17:00.000Z' },
    ],
  },
];

export const DEMO_ROSTER_STUDENTS: AttendanceRosterStudent[] = DEMO_REGISTERED_PERSONS
  .filter((p) => p.role === 'student')
  .map((p) => ({
    id: p.id,
    name: p.name,
    email: p.email,
    department: p.department,
    enrollmentNo: p.enrollmentNo,
    semester: p.semester,
    course: p.course,
    hasAccount: Boolean(p.isVerified),
  }));

export const DEMO_ASSIGNMENTS: Assignment[] = [
  {
    id: 'ASG-01',
    courseCode: 'CS301',
    courseName: 'Data Structures',
    department: 'Computer Science',
    semester: 4,
    title: 'Balanced AVL & Red-Black Tree Implementation',
    description: 'Implement insertion, deletion, and rotation balancing in C++/Python with complexity benchmarks on 10,000 nodes.',
    dueDate: '2026-12-03',
    maxMarks: 25,
    facultyName: 'Dr. Rajesh Kumar',
    facultyId: 'TCH001',
    status: 'active',
    submissions: [
      { studentId: 'STU001', studentName: 'Rahul Sharma', enrollmentNo: 'CS2024001', status: 'pending' },
      { studentId: 'STU002', studentName: 'Priya Patel', enrollmentNo: 'CS2024002', status: 'submitted', submittedAt: '2026-11-28 16:40', submissionNote: 'Submitted AVL + Red-Black benchmark notebook.' },
      { studentId: 'STU005', studentName: 'Ankit Singh', enrollmentNo: 'CS2024003', status: 'graded', submittedAt: '2026-11-27 11:20', marksObtained: 22, feedback: 'Clean rotation invariants and edge-case tests.' },
    ],
  },
  {
    id: 'ASG-02',
    courseCode: 'CS302',
    courseName: 'Algorithms',
    department: 'Computer Science',
    semester: 4,
    title: 'Dynamic Programming & Shortest Path Problem Set',
    description: 'Solve 5 optimization problems using Bellman-Ford, Floyd-Warshall, and memoized state transitions.',
    dueDate: '2026-12-06',
    maxMarks: 30,
    facultyName: 'Dr. Rajesh Kumar',
    facultyId: 'TCH001',
    status: 'active',
    submissions: [
      { studentId: 'STU001', studentName: 'Rahul Sharma', enrollmentNo: 'CS2024001', status: 'submitted', submittedAt: '2026-11-28 19:15', submissionNote: 'Uploaded PDF proof derivations + source code.' },
      { studentId: 'STU002', studentName: 'Priya Patel', enrollmentNo: 'CS2024002', status: 'pending' },
      { studentId: 'STU005', studentName: 'Ankit Singh', enrollmentNo: 'CS2024003', status: 'submitted', submittedAt: '2026-11-28 21:05', submissionNote: 'Completed all 5 problems with time-space analysis.' },
    ],
  },
  {
    id: 'ASG-03',
    courseCode: 'CS402',
    courseName: 'Machine Learning',
    department: 'Computer Science',
    semester: 4,
    title: 'Regularized Logistic Regression & ROC Evaluation',
    description: 'Train L1/L2 classifiers on institutional benchmark dataset and report precision-recall curves.',
    dueDate: '2026-11-25',
    maxMarks: 20,
    facultyName: 'Prof. Meena Iyer',
    facultyId: 'TCH002',
    status: 'closed',
    submissions: [
      { studentId: 'STU001', studentName: 'Rahul Sharma', enrollmentNo: 'CS2024001', status: 'graded', submittedAt: '2026-11-24 18:00', marksObtained: 18, feedback: 'Strong feature scaling analysis and clear confusion matrix.' },
      { studentId: 'STU002', studentName: 'Priya Patel', enrollmentNo: 'CS2024002', status: 'graded', submittedAt: '2026-11-24 15:30', marksObtained: 19, feedback: 'Excellent cross-validation methodology.' },
      { studentId: 'STU005', studentName: 'Ankit Singh', enrollmentNo: 'CS2024003', status: 'graded', submittedAt: '2026-11-25 09:10', marksObtained: 16, feedback: 'Good results; expand hyperparameter discussion.' },
    ],
  },
];

export const DEMO_EXAMS: ExamScheduleItem[] = [
  { id: 'EXM-01', courseCode: 'CS301', courseName: 'Data Structures', department: 'Computer Science', semester: 4, examType: 'End-Semester', date: '2026-12-08', startTime: '10:00', endTime: '13:00', room: 'Examination Hall A-101', invigilator: 'Dr. Rajesh Kumar', status: 'scheduled' },
  { id: 'EXM-02', courseCode: 'CS302', courseName: 'Algorithms', department: 'Computer Science', semester: 4, examType: 'End-Semester', date: '2026-12-11', startTime: '10:00', endTime: '13:00', room: 'Examination Hall A-101', invigilator: 'Dr. Rajesh Kumar', status: 'scheduled' },
  { id: 'EXM-03', courseCode: 'CS402', courseName: 'Machine Learning', department: 'Computer Science', semester: 4, examType: 'End-Semester', date: '2026-12-14', startTime: '14:00', endTime: '17:00', room: 'Lecture Hall A-102', invigilator: 'Prof. Meena Iyer', status: 'scheduled' },
  { id: 'EXM-04', courseCode: 'CS301L', courseName: 'DSA Lab', department: 'Computer Science', semester: 4, examType: 'Practical', date: '2026-12-02', startTime: '11:30', endTime: '14:00', room: 'Computer Lab B-201', invigilator: 'Dr. Rajesh Kumar', status: 'evaluation_pending' },
  { id: 'EXM-05', courseCode: 'CS403', courseName: 'Artificial Intelligence', department: 'Computer Science', semester: 4, examType: 'Mid-Semester', date: '2026-09-20', startTime: '10:00', endTime: '12:00', room: 'Lecture Hall A-103', invigilator: 'Prof. Meena Iyer', status: 'completed' },
];

export const DEMO_MARKS: StudentMarkRecord[] = [
  { id: 'MRK-01', studentId: 'STU001', studentName: 'Rahul Sharma', enrollmentNo: 'CS2024001', department: 'Computer Science', semester: 4, courseCode: 'CS301', courseName: 'Data Structures', credits: 4, internalMarks: 27, externalMarks: 61, totalMarks: 88, grade: 'A+', gradePoints: 9, status: 'published' },
  { id: 'MRK-02', studentId: 'STU001', studentName: 'Rahul Sharma', enrollmentNo: 'CS2024001', department: 'Computer Science', semester: 4, courseCode: 'CS302', courseName: 'Algorithms', credits: 4, internalMarks: 25, externalMarks: 57, totalMarks: 82, grade: 'A', gradePoints: 8.5, status: 'published' },
  { id: 'MRK-03', studentId: 'STU001', studentName: 'Rahul Sharma', enrollmentNo: 'CS2024001', department: 'Computer Science', semester: 4, courseCode: 'CS402', courseName: 'Machine Learning', credits: 3, internalMarks: 28, externalMarks: 63, totalMarks: 91, grade: 'O', gradePoints: 10, status: 'published' },
  { id: 'MRK-04', studentId: 'STU001', studentName: 'Rahul Sharma', enrollmentNo: 'CS2024001', department: 'Computer Science', semester: 4, courseCode: 'CS403', courseName: 'Artificial Intelligence', credits: 3, internalMarks: 24, externalMarks: 54, totalMarks: 78, grade: 'B+', gradePoints: 8, status: 'published' },
  { id: 'MRK-05', studentId: 'STU002', studentName: 'Priya Patel', enrollmentNo: 'CS2024002', department: 'Computer Science', semester: 4, courseCode: 'CS301', courseName: 'Data Structures', credits: 4, internalMarks: 28, externalMarks: 64, totalMarks: 92, grade: 'O', gradePoints: 10, status: 'published' },
  { id: 'MRK-06', studentId: 'STU002', studentName: 'Priya Patel', enrollmentNo: 'CS2024002', department: 'Computer Science', semester: 4, courseCode: 'CS302', courseName: 'Algorithms', credits: 4, internalMarks: 26, externalMarks: 59, totalMarks: 85, grade: 'A+', gradePoints: 9, status: 'published' },
  { id: 'MRK-07', studentId: 'STU005', studentName: 'Ankit Singh', enrollmentNo: 'CS2024003', department: 'Computer Science', semester: 4, courseCode: 'CS301', courseName: 'Data Structures', credits: 4, internalMarks: 22, externalMarks: 49, totalMarks: 71, grade: 'B', gradePoints: 7, status: 'draft' },
  { id: 'MRK-08', studentId: 'STU005', studentName: 'Ankit Singh', enrollmentNo: 'CS2024003', department: 'Computer Science', semester: 4, courseCode: 'CS302', courseName: 'Algorithms', credits: 4, internalMarks: 23, externalMarks: 52, totalMarks: 75, grade: 'B+', gradePoints: 8, status: 'published' },
];

export const DEMO_FEES: FeeRecord[] = [
  { id: 'FEE-2026-01', studentId: 'STU001', studentName: 'Rahul Sharma', enrollmentNo: 'CS2024001', department: 'Computer Science', course: 'B.Tech CSE', semester: 4, term: 'Odd Semester 2026-27', tuitionFee: 78000, labFee: 8500, examFee: 3500, libraryFee: 2000, totalAmount: 92000, paidAmount: 92000, dueDate: '2026-08-15', paidDate: '2026-08-10', receiptNo: 'RCP-2026-4410', status: 'paid' },
  { id: 'FEE-2026-02', studentId: 'STU001', studentName: 'Rahul Sharma', enrollmentNo: 'CS2024001', department: 'Computer Science', course: 'B.Tech CSE', semester: 4, term: 'End-Sem Examination Fee (2026-27)', tuitionFee: 0, labFee: 1500, examFee: 3500, libraryFee: 0, totalAmount: 5000, paidAmount: 0, dueDate: '2026-12-05', status: 'pending' },
  { id: 'FEE-2026-03', studentId: 'STU002', studentName: 'Priya Patel', enrollmentNo: 'CS2024002', department: 'Computer Science', course: 'B.Tech CSE', semester: 4, term: 'Odd Semester 2026-27', tuitionFee: 78000, labFee: 8500, examFee: 3500, libraryFee: 2000, totalAmount: 92000, paidAmount: 92000, dueDate: '2026-08-15', paidDate: '2026-08-11', receiptNo: 'RCP-2026-4419', status: 'paid' },
  { id: 'FEE-2026-04', studentId: 'STU003', studentName: 'Amit Kumar', enrollmentNo: 'EC2024001', department: 'Electronics', course: 'B.Tech ECE', semester: 6, term: 'Odd Semester 2026-27', tuitionFee: 75000, labFee: 7500, examFee: 3500, libraryFee: 2000, totalAmount: 88000, paidAmount: 44000, dueDate: '2026-11-15', status: 'overdue' },
  { id: 'FEE-2026-05', studentId: 'STU004', studentName: 'Neha Gupta', enrollmentNo: 'ME2024001', department: 'Mechanical', course: 'B.Tech ME', semester: 2, term: 'Odd Semester 2026-27', tuitionFee: 72000, labFee: 7000, examFee: 3500, libraryFee: 2000, totalAmount: 84500, paidAmount: 84500, dueDate: '2026-08-15', paidDate: '2026-08-09', receiptNo: 'RCP-2026-4398', status: 'paid' },
  { id: 'FEE-2026-06', studentId: 'STU005', studentName: 'Ankit Singh', enrollmentNo: 'CS2024003', department: 'Computer Science', course: 'B.Tech CSE', semester: 4, term: 'Odd Semester 2026-27', tuitionFee: 78000, labFee: 8500, examFee: 3500, libraryFee: 2000, totalAmount: 92000, paidAmount: 92000, dueDate: '2026-08-15', paidDate: '2026-08-14', receiptNo: 'RCP-2026-4482', status: 'paid' },
];

export const DEMO_ADMISSIONS: AdmissionApplication[] = [
  { id: 'ADM-01', applicationNo: 'APP-2027-0184', applicantName: 'Aarav Sen', email: 'aarav.sen@example.edu', phone: '+91 98311 22001', program: 'B.Tech CSE', department: 'Computer Science', entranceScore: 96.4, boardPercent: 93.8, appliedDate: '2026-11-24', category: 'Merit Quota', status: 'pending', notes: 'All academic transcripts verified.' },
  { id: 'ADM-02', applicationNo: 'APP-2027-0189', applicantName: 'Ishita Banerjee', email: 'ishita.b@example.edu', phone: '+91 98311 22008', program: 'B.Tech ECE', department: 'Electronics', entranceScore: 91.2, boardPercent: 89.4, appliedDate: '2026-11-25', category: 'General', status: 'pending', notes: 'Awaiting final department seat confirmation.' },
  { id: 'ADM-03', applicationNo: 'APP-2027-0172', applicantName: 'Rohan Malhotra', email: 'rohan.m@example.edu', phone: '+91 98311 22014', program: 'MBA', department: 'Management', entranceScore: 94.0, boardPercent: 86.5, appliedDate: '2026-11-20', category: 'CAT Qualifier', status: 'approved', notes: 'Admission offer letter dispatched.' },
  { id: 'ADM-04', applicationNo: 'APP-2027-0165', applicantName: 'Kavya Nair', email: 'kavya.n@example.edu', phone: '+91 98311 22019', program: 'B.Tech CSE', department: 'Computer Science', entranceScore: 87.5, boardPercent: 88.0, appliedDate: '2026-11-18', category: 'General', status: 'waitlisted', notes: 'Waitlist #3 for Round 2 allotment.' },
  { id: 'ADM-05', applicationNo: 'APP-2027-0158', applicantName: 'Devansh Kulkarni', email: 'devansh.k@example.edu', phone: '+91 98311 22022', program: 'B.Tech ME', department: 'Mechanical', entranceScore: 84.1, boardPercent: 82.6, appliedDate: '2026-11-16', category: 'General', status: 'approved', notes: 'Fee deposit completed.' },
];

export const DEMO_ACTIVITIES: SystemActivity[] = [
  { id: 'act-1', actor: 'Controller of Exams', actorRole: 'admin', action: 'Published End-Semester Exam Schedule for Odd Semester 2026-27', module: 'Examinations', timestamp: '25 mins ago', severity: 'info' },
  { id: 'act-2', actor: 'Dr. Rajesh Kumar', actorRole: 'teacher', action: 'Submitted CS301 attendance session (94% attendance recorded)', module: 'Attendance', timestamp: '1 hour ago', severity: 'success' },
  { id: 'act-3', actor: 'Priya Patel', actorRole: 'student', action: 'Submitted CS301 AVL & Red-Black Tree Assignment', module: 'Assignments', timestamp: '2 hours ago', severity: 'info' },
  { id: 'act-4', actor: 'Prof. Meena Iyer', actorRole: 'teacher', action: 'Requested Seminar Hall C-301 booking for AI Colloquium', module: 'Room Booking', timestamp: '3 hours ago', severity: 'warning' },
  { id: 'act-5', actor: 'Finance Office', actorRole: 'admin', action: 'Reconciled 4 semester tuition fee receipts for B.Tech CSE', module: 'Fee Collection', timestamp: 'Yesterday', severity: 'success' },
];

export function buildDemoBootstrap(role: UserRole): BootstrapResponse {
  const user = DEMO_USERS[role];
  const visibleNotices = DEMO_NOTICES.filter(
    (n) => !n.targetRole || n.targetRole === 'all' || n.targetRole === role,
  );
  const visibleGrievances =
    role === 'student'
      ? DEMO_GRIEVANCES.filter((g) => g.submittedBy === user.name)
      : role === 'teacher'
        ? DEMO_GRIEVANCES.filter((g) => g.assignedTo === 'teacher' || g.submittedBy === user.name)
        : DEMO_GRIEVANCES;

  return {
    notices: visibleNotices,
    feedbacks: DEMO_FEEDBACKS,
    userSkills: DEMO_SKILLS,
    internships: DEMO_INTERNSHIPS,
    rooms: DEMO_ROOMS,
    bookings: DEMO_BOOKINGS,
    grievances: visibleGrievances,
    attendanceSession: null,
    schedule:
      role === 'teacher'
        ? DEMO_SCHEDULE.filter((slot) => slot.facultyId === user.id || slot.department === user.department)
        : role === 'student'
          ? DEMO_SCHEDULE.filter((slot) => slot.department === user.department && slot.semester === user.semester)
          : DEMO_SCHEDULE,
    departments: DEMO_DEPARTMENTS,
    notifications: [
      { id: 'notif-1', title: 'End-Semester Exam Timetable Released', desc: 'Odd Semester 2026-27 examination dates are now available in Academics.', date: '2026-11-29', unread: true, type: 'info' },
      { id: 'notif-2', title: role === 'admin' ? '2 Admissions Pending Review' : role === 'teacher' ? 'CS302 Submissions Ready for Grading' : 'Assignment Due Soon: CS301', desc: role === 'admin' ? 'Aarav Sen and Ishita Banerjee applications are awaiting approval.' : role === 'teacher' ? '2 new submissions received for Dynamic Programming problem set.' : 'Balanced AVL & Red-Black Tree Implementation is due Dec 3.', date: '2026-11-28', unread: true, type: 'warning' },
      { id: 'notif-3', title: 'Attendance Synced', desc: 'Recent session records have been verified and stored.', date: '2026-11-27', unread: false, type: 'success' },
    ],
    registeredPersons: role === 'admin' ? DEMO_REGISTERED_PERSONS : [],
    registeredUsers: role === 'admin' ? Object.values(DEMO_USERS) : [],
    activities: role === 'admin' ? DEMO_ACTIVITIES : [],
  };
}

export function computeLetterGrade(total: number): { grade: string; gradePoints: number } {
  if (total >= 90) return { grade: 'O', gradePoints: 10 };
  if (total >= 85) return { grade: 'A+', gradePoints: 9 };
  if (total >= 80) return { grade: 'A', gradePoints: 8.5 };
  if (total >= 75) return { grade: 'B+', gradePoints: 8 };
  if (total >= 70) return { grade: 'B', gradePoints: 7 };
  if (total >= 60) return { grade: 'C', gradePoints: 6 };
  if (total >= 50) return { grade: 'D', gradePoints: 5 };
  return { grade: 'F', gradePoints: 0 };
}
