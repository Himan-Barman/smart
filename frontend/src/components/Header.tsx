import toast from 'react-hot-toast';
import { getDemoNotifications, markDemoNotificationsRead } from '../data/demoNotifications';
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  DoorOpen,
  FileSpreadsheet,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquare,
  QrCode,
  Scale,
  Search,
  Target,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import type { PageType } from '../types';
import { Breadcrumbs, type BreadcrumbItem } from './ui';

type HeaderNotification = {
  id: string;
  title: string;
  desc: string;
  date: string;
  unread: boolean;
};

const PAGE_META: Record<PageType, { label: string; section: string }> = {
  dashboard: { label: 'Dashboard', section: 'Overview' },
  schedule: { label: 'Schedule & Calendar', section: 'Academics' },
  departments: { label: 'Courses & Curriculum', section: 'Academics' },
  department_detail: { label: 'Department Curriculum', section: 'Academics' },
  course_detail: { label: 'Program Overview', section: 'Academics' },
  attendance: { label: 'Attendance', section: 'Academics' },
  academics: { label: 'Assignments & Exams', section: 'Academics' },
  skills: { label: 'Skills & Internships', section: 'Academics' },
  fees: { label: 'Fees & Finance', section: 'Operations' },
  notices: { label: 'Notice Board', section: 'Operations' },
  rooms: { label: 'Room Booking', section: 'Operations' },
  grievances: { label: 'Grievances', section: 'Operations' },
  feedback: { label: 'Feedback', section: 'Operations' },
  admissions: { label: 'Admissions', section: 'Administration' },
  admin_upload: { label: 'User Management', section: 'Administration' },
  profile: { label: 'Profile', section: 'Account' },
  notifications: { label: 'Notifications', section: 'Account' },
};

const SIDEBAR_ROOT_META: Record<PageType, { label: string; rootPage: PageType; icon: React.ReactNode }> = {
  dashboard: { label: 'Dashboard', rootPage: 'dashboard', icon: <LayoutDashboard size={14} strokeWidth={2} /> },
  departments: { label: 'Courses', rootPage: 'departments', icon: <Building2 size={14} strokeWidth={2} /> },
  department_detail: { label: 'Courses', rootPage: 'departments', icon: <Building2 size={14} strokeWidth={2} /> },
  course_detail: { label: 'Courses', rootPage: 'departments', icon: <Building2 size={14} strokeWidth={2} /> },
  schedule: { label: 'Timetable', rootPage: 'schedule', icon: <CalendarDays size={14} strokeWidth={2} /> },
  attendance: { label: 'Attendance', rootPage: 'attendance', icon: <QrCode size={14} strokeWidth={2} /> },
  academics: { label: 'Assessments', rootPage: 'academics', icon: <ClipboardCheck size={14} strokeWidth={2} /> },
  skills: { label: 'Skills', rootPage: 'skills', icon: <Target size={14} strokeWidth={2} /> },
  fees: { label: 'Fees', rootPage: 'fees', icon: <CreditCard size={14} strokeWidth={2} /> },
  notices: { label: 'Notices', rootPage: 'notices', icon: <Megaphone size={14} strokeWidth={2} /> },
  rooms: { label: 'Rooms', rootPage: 'rooms', icon: <DoorOpen size={14} strokeWidth={2} /> },
  grievances: { label: 'Grievances', rootPage: 'grievances', icon: <Scale size={14} strokeWidth={2} /> },
  feedback: { label: 'Feedback', rootPage: 'feedback', icon: <MessageSquare size={14} strokeWidth={2} /> },
  admissions: { label: 'Admissions', rootPage: 'admissions', icon: <FileSpreadsheet size={14} strokeWidth={2} /> },
  admin_upload: { label: 'Users', rootPage: 'admin_upload', icon: <Users size={14} strokeWidth={2} /> },
  profile: { label: 'Profile', rootPage: 'profile', icon: <UserCircle size={14} strokeWidth={2} /> },
  notifications: { label: 'Dashboard', rootPage: 'dashboard', icon: <LayoutDashboard size={14} strokeWidth={2} /> },
};


const Header: React.FC = () => {
  const {
    currentPage,
    setSidebarOpen,
    setCurrentPage,
    goBack,
    canGoBack,
    navTrail,
    departments,
    notices,
    rooms,
    grievances,
    schedule,
    assignments,
  } = useApp();
  const { currentUser, isDemoSession } = useAuth();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<HeaderNotification[]>([]);

  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotificationsOpen(false);
        searchInputRef.current?.blur();
        return;
      }

      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (e.key === '/' && !isEditable && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setSearchOpen(true);
        searchInputRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const loadNotifications = useCallback(async () => {
    if (isDemoSession) {
      setNotifications(getDemoNotifications(currentUser?.role ?? 'student'));
      return;
    }
    try {
      const list = await api.notifications.list();
      setNotifications(list.map(({ id, title, desc, date, unread }) => ({ id, title, desc, date, unread })));
    } catch {
      setNotifications([]);
    }
  }, [isDemoSession, currentUser?.role]);

  useEffect(() => {
    const refresh = () => {
      void loadNotifications();
    };
    refresh();
    const interval = isDemoSession ? undefined : window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    window.addEventListener('smart-campus-notifications-updated', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('smart-campus-notifications-updated', refresh);
    };
  }, [isDemoSession, loadNotifications]);

  const markHeaderRead = async (id?: string) => {
    try {
      if (isDemoSession) markDemoNotificationsRead(currentUser?.role ?? 'student', id);
      else if (id) await api.notifications.markRead(id);
      else await api.notifications.markAllRead();
      setNotifications(prev => prev.map(item => !id || item.id === id ? { ...item, unread: false } : item));
      window.dispatchEvent(new Event('smart-campus-notifications-updated'));
    } catch { toast.error('Could not update notifications. Please try again.'); }
  };

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase();
    const results: Array<{ title: string; subtitle: string; type: string; icon: React.ReactNode; navigateTo: PageType }> = [];

    if (currentUser?.role !== 'student') {
      departments.forEach((d) => {
        if (d.name.toLowerCase().includes(query) || d.hod.toLowerCase().includes(query) || d.code.toLowerCase().includes(query)) {
          results.push({
            title: `${d.name} (${d.code})`,
            subtitle: `HOD: ${d.hod}`,
            type: 'Department',
            icon: <Building2 size={15} />,
            navigateTo: 'departments',
          });
        }
        d.semesters.forEach((s) => {
          s.subjects.forEach((sub) => {
            if (sub.name.toLowerCase().includes(query) || sub.code.toLowerCase().includes(query)) {
              results.push({
                title: `${sub.code} — ${sub.name}`,
                subtitle: `${d.name} • Sem ${s.semester}`,
                type: 'Course',
                icon: <BookOpen size={15} />,
                navigateTo: 'departments',
              });
            }
          });
        });
      });
    }

    assignments.forEach((a) => {
      if (a.title.toLowerCase().includes(query) || a.courseCode.toLowerCase().includes(query)) {
        results.push({
          title: a.title,
          subtitle: `${a.courseCode} • Due ${a.dueDate}`,
          type: 'Assignment',
          icon: <ClipboardCheck size={15} />,
          navigateTo: 'academics',
        });
      }
    });

    notices.forEach((n) => {
      if (n.title.toLowerCase().includes(query) || n.content.toLowerCase().includes(query)) {
        results.push({
          title: n.title,
          subtitle: `Posted on ${n.date}`,
          type: 'Notice',
          icon: <Megaphone size={15} />,
          navigateTo: 'notices',
        });
      }
    });

    rooms.forEach((r) => {
      if (r.name.toLowerCase().includes(query) || r.building.toLowerCase().includes(query)) {
        results.push({
          title: r.name,
          subtitle: `Capacity: ${r.capacity} • ${r.building}`,
          type: 'Room',
          icon: <DoorOpen size={15} />,
          navigateTo: 'rooms',
        });
      }
    });

    grievances.forEach((g) => {
      if (g.subject.toLowerCase().includes(query)) {
        results.push({
          title: g.subject,
          subtitle: `Status: ${g.status.replace('_', ' ')}`,
          type: 'Grievance',
          icon: <Scale size={15} />,
          navigateTo: 'grievances',
        });
      }
    });

    schedule.forEach((s) => {
      if (s.subject.toLowerCase().includes(query) || s.courseCode.toLowerCase().includes(query)) {
        results.push({
          title: `${s.courseCode} — ${s.subject}`,
          subtitle: `${s.day} • ${s.startTime}-${s.endTime} • ${s.room}`,
          type: 'Schedule',
          icon: <CalendarDays size={15} />,
          navigateTo: 'schedule',
        });
      }
    });

    return results.slice(0, 8);
  }, [assignments, currentUser?.role, departments, grievances, notices, rooms, schedule, searchQuery]);

  const handleResultClick = (page: PageType) => {
    setCurrentPage(page);
    setSearchOpen(false);
    setSearchQuery('');
  };

  const isSubPage = currentPage === 'department_detail' || currentPage === 'course_detail' || currentPage === 'notifications' || currentPage === 'profile';
  const meta = PAGE_META[currentPage];
  const rootMeta = SIDEBAR_ROOT_META[currentPage];
  const unreadCount = notifications.filter((n) => n.unread).length;

  const breadcrumbItems = useMemo<BreadcrumbItem[]>(() => {
    if (navTrail.length > 0) {
      return navTrail.map((step, idx) => ({
        label: step.label,
        icon: idx === 0 ? rootMeta.icon : undefined,
        onClick: step.onClick ?? (idx === 0 ? () => setCurrentPage(rootMeta.rootPage) : undefined),
      }));
    }

    const items: BreadcrumbItem[] = [
      {
        label: rootMeta.label,
        icon: rootMeta.icon,
        onClick: () => setCurrentPage(rootMeta.rootPage),
      },
    ];
    if (meta.label !== rootMeta.label) {
      items.push({ label: meta.label });
    }
    return items;
  }, [navTrail, rootMeta, meta.label, setCurrentPage]);

  const currentStep = breadcrumbItems[breadcrumbItems.length - 1];
  const parentSteps = breadcrumbItems.slice(0, -1);

  return (
    <header className={`header ${searchOpen ? 'header--search-open' : ''}`}>
      <div className="header__left">
        {isSubPage && canGoBack ? (
          <button
            type="button"
            className="header__back-btn"
            onClick={goBack}
            aria-label="Go back"
          >
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>
        ) : (
          <button
            type="button"
            className="header__menu-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>
        )}

        <div className="header__context">
          <Breadcrumbs items={breadcrumbItems} />
        </div>

        <div className="header__mobile-copy">
          <span>{currentStep?.label ?? meta.label}</span>
          {parentSteps.length > 0 ? (
            <div className="header__mobile-trail" aria-label="Navigation path">
              {parentSteps.map((step, idx) => (
                <React.Fragment key={`${step.label}-${idx}`}>
                  {idx > 0 ? <ChevronRight size={11} aria-hidden="true" /> : null}
                  {step.onClick ? (
                    <button type="button" onClick={step.onClick}>
                      {step.label}
                    </button>
                  ) : (
                    <span>{step.label}</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          ) : (
            <small>{meta.section} • Smart Campus</small>
          )}
        </div>
      </div>

      <div className="header__right">
        <div className="header__term-pill" title="University workspace">
          <span className="header__term-dot" aria-hidden="true" />
          <span>Campus workspace</span>
        </div>

        <div className="header__search-wrap" ref={searchRef}>
          <button
            type="button"
            className={`header__mobile-search-btn ${searchOpen ? 'active' : ''}`}
            onClick={() => {
              setSearchOpen((open) => {
                const next = !open;
                if (next) window.setTimeout(() => searchInputRef.current?.focus(), 120);
                return next;
              });
            }}
            aria-label="Search campus"
          >
            <Search size={18} />
          </button>

          <div className={`header__search ${searchOpen ? 'header__search--expanded' : ''}`}>
            <Search size={15} className="search-icon-left" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search courses, notices, rooms..."
              aria-label="Search university records"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchOpen(true)}
              autoComplete="off"
            />
            {searchQuery ? (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search query"
              >
                <X size={12} />
              </button>
            ) : (
              <kbd className="header__kbd" aria-hidden="true">/</kbd>
            )}
            <button type="button" className="header__mobile-search-close" onClick={() => {
              setSearchOpen(false);
              setSearchQuery('');
              searchInputRef.current?.blur();
            }} aria-label="Close search"><X size={18} /></button>
          </div>

          {searchOpen ? (
            <div className="header__search-dropdown" role="region" aria-label="Search results">
              <div className="search-popup__results">
                {searchQuery.trim().length > 0 ? (
                  <div>
                    <p className="search-popup__section-title">
                      Matching Records ({searchResults.length})
                    </p>
                    {searchResults.map((result, i) => (
                      <button
                        key={`${result.title}-${i}`}
                        type="button"
                        className="search-result-item"
                        onClick={() => handleResultClick(result.navigateTo)}
                      >
                        <div className="search-result-icon" aria-hidden="true">
                          {result.icon}
                        </div>
                        <div className="search-result-info">
                          <h4>{result.title}</h4>
                          <span>{result.subtitle}</span>
                        </div>
                        <span className="search-result-badge">{result.type}</span>
                      </button>
                    ))}
                    {searchResults.length === 0 ? (
                      <div className="search-empty">No matches found for &ldquo;{searchQuery}&rdquo;</div>
                    ) : null}
                  </div>
                ) : (
                  <div>
                    <p className="search-popup__section-title">Quick Filters</p>
                    <div className="search-recent-tags">
                      <button type="button" onClick={() => setSearchQuery('Computer Science')}>
                        Departments
                      </button>
                      <button type="button" onClick={() => setSearchQuery('CS301')}>
                        CS301
                      </button>
                      <button type="button" onClick={() => setSearchQuery('Exam')}>
                        Examinations
                      </button>
                      <button type="button" onClick={() => setSearchQuery('Lab')}>
                        Labs
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>

        <span className="header__divider" aria-hidden="true" />

        <div className="header__notification-wrap" ref={notifRef}>
          <button
            type="button"
            className={`header__icon-btn header__notification ${notificationsOpen ? 'active' : ''}`}
            onClick={() => setNotificationsOpen((prev) => !prev)}
            aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
            aria-expanded={notificationsOpen}
          >
            <Bell size={18} />
            {unreadCount > 0 ? (
              <span className="header__notification-badge" aria-hidden="true">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            ) : null}
          </button>

          {notificationsOpen ? (
            <div className="notifications-dropdown" role="region" aria-label="Notifications panel">
              <div className="notifications-dropdown__header">
                <div className="notifications-dropdown__title-wrap">
                  <h3>Notifications</h3>
                  {unreadCount > 0 ? (
                    <span className="notifications-dropdown__count">{unreadCount} new</span>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="mark-all-read"
                  onClick={() => void markHeaderRead()}
                >
                  Mark all read
                </button>
              </div>
              <div className="notifications-dropdown__list">
                {notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`notification-item ${notif.unread ? 'unread' : ''}`}
                    onClick={() => void markHeaderRead(notif.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        void markHeaderRead(notif.id);
                      }
                    }}
                  >
                    <div className="notification-icon" aria-hidden="true">
                      <Bell size={15} />
                    </div>
                    <div className="notification-content">
                      <h4>{notif.title}</h4>
                      <p>{notif.desc}</p>
                      <span className="notification-time">{notif.date}</span>
                    </div>
                    {notif.unread ? <div className="notification-unread-dot" aria-hidden="true" /> : null}
                  </div>
                ))}
                {notifications.length === 0 ? (
                  <div className="notification-item">
                    <div className="notification-content">
                      <p>No notifications right now.</p>
                    </div>
                  </div>
                ) : null}
              </div>
              <div className="notifications-dropdown__footer">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentPage('notifications');
                    setNotificationsOpen(false);
                  }}
                >
                  View all notifications
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
};

export default Header;
