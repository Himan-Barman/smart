export type HolidayClassification = 'List-I' | 'List-II' | 'National';

export interface GovernmentHolidayEntry {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  description: string;
  classification: HolidayClassification;
  authority: string;
}

/**
 * Official 2026 Government of West Bengal Finance (Audit) Department holiday list
 * (synchronized with backend `WEST_BENGAL_GOVERNMENT_HOLIDAYS_2026`),
 * plus invariant fixed-date national statutory holidays for adjacent 2025/2027 academic years.
 */
export const OFFICIAL_GOVERNMENT_HOLIDAYS: GovernmentHolidayEntry[] = [
  // ── 2025 Statutory National Holidays (Odd Sem 2025-2026 coverage) ──────────
  {
    id: 'gov-2025-08-15',
    title: 'Independence Day',
    date: '2025-08-15',
    description: 'National Public Holiday under N.I. Act (List-I)',
    classification: 'National',
    authority: 'Government of India',
  },
  {
    id: 'gov-2025-10-02',
    title: 'Gandhi Jayanti',
    date: '2025-10-02',
    description: 'National Public Holiday under N.I. Act (List-I)',
    classification: 'National',
    authority: 'Government of India',
  },
  {
    id: 'gov-2025-12-25',
    title: 'Christmas Day',
    date: '2025-12-25',
    description: 'National Public Holiday under N.I. Act (List-I)',
    classification: 'National',
    authority: 'Government of India',
  },

  // ── 2026 Government of West Bengal Official List (48 Gazetted Holidays) ───
  {
    id: 'gov-2026-01-01',
    title: "New Year's Day",
    date: '2026-01-01',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-01-12',
    title: 'Birthday of Swami Vivekananda',
    date: '2026-01-12',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-01-22',
    title: 'Day before Saraswati Puja',
    date: '2026-01-22',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-01-23',
    title: "Netaji's Birthday / Saraswati Puja",
    date: '2026-01-23',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-01-26',
    title: 'Republic Day',
    date: '2026-01-26',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-02-04',
    title: 'Shab-e-Barat',
    date: '2026-02-04',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-02-14',
    title: 'Birthday of Thakur Panchanan Barma',
    date: '2026-02-14',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-03-03',
    title: 'Doljatra',
    date: '2026-03-03',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-03-04',
    title: 'Holi',
    date: '2026-03-04',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-03-17',
    title: 'Birthday of Shri Shri Harichand Thakur',
    date: '2026-03-17',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-03-20',
    title: 'Day before Eid-Ul-Fitr',
    date: '2026-03-20',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-03-21',
    title: 'Eid-Ul-Fitr',
    date: '2026-03-21',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-03-26',
    title: 'Ram Navami',
    date: '2026-03-26',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-03-31',
    title: 'Mahavir Jayanti',
    date: '2026-03-31',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-04-03',
    title: 'Good Friday',
    date: '2026-04-03',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-04-14',
    title: 'Birthday of Dr. B. R. Ambedkar',
    date: '2026-04-14',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-04-15',
    title: 'Bengali New Year',
    date: '2026-04-15',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-05-01',
    title: 'May Day / Buddha Purnima',
    date: '2026-05-01',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-05-09',
    title: 'Birthday of Rabindranath Tagore',
    date: '2026-05-09',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-05-26',
    title: 'Day before Id-Ud-Zoha',
    date: '2026-05-26',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-05-27',
    title: 'Id-Ud-Zoha (Bakrid)',
    date: '2026-05-27',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-06-26',
    title: 'Muharram',
    date: '2026-06-26',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-07-13',
    title: 'Birthday of Poet Bhanu Bhakt',
    date: '2026-07-13',
    description: 'West Bengal Government district holiday for Darjeeling and Kalimpong, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-07-16',
    title: 'Rathayatra',
    date: '2026-07-16',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-08-15',
    title: 'Independence Day',
    date: '2026-08-15',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-08-26',
    title: 'Fateha-Dwaz-Daham',
    date: '2026-08-26',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-08-28',
    title: 'Rakhi Bandhan',
    date: '2026-08-28',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-09-04',
    title: 'Janmashtami',
    date: '2026-09-04',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-09-17',
    title: 'Viswakarma Puja',
    date: '2026-09-17',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-10-02',
    title: 'Gandhi Jayanti',
    date: '2026-10-02',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-10-10',
    title: 'Mahalaya',
    date: '2026-10-10',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-10-15',
    title: 'Durga Puja, Maha Chaturthi',
    date: '2026-10-15',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-10-16',
    title: 'Durga Puja, Maha Panchami',
    date: '2026-10-16',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-10-17',
    title: 'Durga Puja, Maha Shashthi',
    date: '2026-10-17',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-10-19',
    title: 'Durga Puja, Maha Astami',
    date: '2026-10-19',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-10-20',
    title: 'Durga Puja, Maha Nabami',
    date: '2026-10-20',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-10-21',
    title: 'Durga Puja, Dasami',
    date: '2026-10-21',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-10-22',
    title: 'Additional Day for Durga Puja (Ekadashi)',
    date: '2026-10-22',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-10-23',
    title: 'Additional Day for Durga Puja',
    date: '2026-10-23',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-10-24',
    title: 'Additional Day for Durga Puja',
    date: '2026-10-24',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-10-26',
    title: 'Additional Day for Lakshmi Puja',
    date: '2026-10-26',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-11-09',
    title: 'Additional Day for Kali Puja',
    date: '2026-11-09',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-11-10',
    title: 'Additional Day for Kali Puja',
    date: '2026-11-10',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-11-11',
    title: 'Bhratridwitiya',
    date: '2026-11-11',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-11-12',
    title: 'Day after Bhratridwitiya',
    date: '2026-11-12',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-11-16',
    title: 'Additional Day for Chhat Puja',
    date: '2026-11-16',
    description: 'West Bengal Government holiday, List-II',
    classification: 'List-II',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-11-24',
    title: 'Birthday of Guru Nanak',
    date: '2026-11-24',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2026-12-25',
    title: 'Christmas Day',
    date: '2026-12-25',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },

  // ── 2027 Fixed-Date Statutory Holidays (Even Sem 2026-2027 coverage) ─────
  {
    id: 'gov-2027-01-01',
    title: "New Year's Day",
    date: '2027-01-01',
    description: 'Statutory Public Holiday (List-I)',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2027-01-12',
    title: 'Birthday of Swami Vivekananda',
    date: '2027-01-12',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2027-01-23',
    title: "Netaji's Birthday",
    date: '2027-01-23',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2027-01-26',
    title: 'Republic Day',
    date: '2027-01-26',
    description: 'National Public Holiday under N.I. Act (List-I)',
    classification: 'National',
    authority: 'Government of India',
  },
  {
    id: 'gov-2027-04-14',
    title: 'Birthday of Dr. B. R. Ambedkar',
    date: '2027-04-14',
    description: 'National & State Public Holiday (List-I)',
    classification: 'National',
    authority: 'Government of India',
  },
  {
    id: 'gov-2027-04-15',
    title: 'Bengali New Year',
    date: '2027-04-15',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2027-05-01',
    title: 'May Day',
    date: '2027-05-01',
    description: 'Public Holiday under N.I. Act (List-I)',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
  {
    id: 'gov-2027-05-09',
    title: 'Birthday of Rabindranath Tagore',
    date: '2027-05-09',
    description: 'West Bengal Government public holiday, List-I',
    classification: 'List-I',
    authority: 'Govt. of West Bengal',
  },
];

export const WEST_BENGAL_HOLIDAYS_2026 = OFFICIAL_GOVERNMENT_HOLIDAYS.filter((h) =>
  h.date.startsWith('2026-'),
);

export type LeaveSourceLabel =
  | 'Govt Holiday (List-I)'
  | 'Govt Holiday (List-II)'
  | 'National Holiday'
  | 'Institutional Leave'
  | 'Academic Break';

export const classifyLeaveSource = (title: string, description?: string): LeaveSourceLabel => {
  const haystack = `${title} ${description || ''}`.toLowerCase();
  if (haystack.includes('list-ii')) return 'Govt Holiday (List-II)';
  if (haystack.includes('list-i') || haystack.includes('west bengal government')) {
    return 'Govt Holiday (List-I)';
  }
  if (haystack.includes('national')) return 'National Holiday';
  if (haystack.includes('break') || haystack.includes('vacation')) return 'Academic Break';
  return 'Institutional Leave';
};

export const isGovernmentLeave = (title: string, description?: string): boolean => {
  const source = classifyLeaveSource(title, description);
  return (
    source === 'Govt Holiday (List-I)' ||
    source === 'Govt Holiday (List-II)' ||
    source === 'National Holiday'
  );
};
