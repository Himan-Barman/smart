export * from './core';
export * from './types';

import { authApi } from './auth';
import { appApi } from './app';
import { usersApi } from './users';
import { profileApi } from './profile';
import { noticesApi } from './notices';
import { feedbackApi } from './feedback';
import { skillsApi } from './skills';
import { bookingsApi } from './bookings';
import { roomsApi } from './rooms';
import { grievancesApi } from './grievances';
import { attendanceApi } from './attendance';
import { scheduleApi } from './schedule';
import { departmentsApi } from './departments';
import { notificationsApi } from './notifications';
import { calendarApi } from './calendar';
import { academicApi } from './academic';
import { feesApi } from './fees';
import { admissionsApi } from './admissions';

export const api = {
  auth: authApi,
  app: appApi,
  users: usersApi,
  profile: profileApi,
  notices: noticesApi,
  feedback: feedbackApi,
  skills: skillsApi,
  bookings: bookingsApi,
  rooms: roomsApi,
  grievances: grievancesApi,
  attendance: attendanceApi,
  schedule: scheduleApi,
  departments: departmentsApi,
  notifications: notificationsApi,
  calendar: calendarApi,
  academic: academicApi,
  fees: feesApi,
  admissions: admissionsApi,
};
