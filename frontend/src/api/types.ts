import type {
  Notice, Feedback, Skill, Room, Booking, Grievance, AttendanceSession,
  ScheduleSlot, Department, RegisteredPerson, User, SystemActivity
} from '../types';

export type BootstrapResponse = {
  notices: Notice[];
  feedbacks: Feedback[];
  userSkills: Skill[];
  internships: Array<{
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
  }>;
  rooms: Room[];
  bookings: Booking[];
  grievances: Grievance[];
  attendanceSession: AttendanceSession | null;
  schedule: ScheduleSlot[];
  departments: Department[];
  notifications: Array<{ id: string; title: string; desc: string; date: string; unread: boolean; type: 'info' | 'success' | 'warning' | 'error' }>;
  registeredPersons: RegisteredPerson[];
  registeredUsers: User[];
  activities: SystemActivity[];
};

export type CalendarResponse = Array<{
  id: string;
  year: string;
  currentYear: boolean;
  semesters: Array<{
    id: string;
    num: number;
    label: string;
    startDate: string;
    endDate: string;
    events: Array<{
      id: string;
      title: string;
      startDate: string;
      endDate?: string;
      type: 'academic' | 'exam' | 'holiday' | 'event' | 'registration';
      description?: string;
    }>;
  }>;
}>;

