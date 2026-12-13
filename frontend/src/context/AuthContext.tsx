import React, { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import type {
  User,
  UserRole,
  RegisteredPerson,
  AuthStep,
} from '../types';
import { api, tokenStore } from '../api';
import { ApiError } from '../api/core';
import { DEMO_REGISTERED_PERSONS, DEMO_USERS } from '../data/umsInstitutionalData';

import { DEMO_ENABLED } from '../config/features';

const DEMO_ROLE_STORAGE_KEY = 'ums-demo-role';


interface AuthContextType {
  authStep: AuthStep;
  currentUser: User | null;
  isDemoSession: boolean;
  registeredPersons: RegisteredPerson[];
  registeredUsers: User[];
  otpEmail: string;
  pendingSignup: RegisteredPerson | null;
  verifiedOtpCode: string;

  login: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  loginAsDemoRole: (role: UserRole) => void;
  startSignup: (email: string, identifier: string) => Promise<{ success: boolean; message: string; person?: RegisteredPerson }>;
  verifyOTPOnly: (code: string) => Promise<{ success: boolean; message: string }>;
  completeSignup: (password: string) => Promise<{ success: boolean; message: string }>;
  resendOTP: () => Promise<void>;
  logout: () => void;
  logoutAllDevices: () => Promise<{ success: boolean; revokedSessions: number }>;
  setAuthStep: (step: AuthStep) => void;
  setCurrentUser: (user: User) => void;
  updateProfile: (updates: { name?: string; email?: string; phone?: string; bio?: string; officeLocation?: string }) => Promise<User>;

  uploadPersons: (persons: RegisteredPerson[]) => Promise<{ count: number; errors: string[]; duplicates: string[] }>;
  addRegisteredPersonLocal: (person: RegisteredPerson) => void;
  updateRegisteredPersonLocal: (id: string, updates: Partial<RegisteredPerson>) => void;
  removeRegisteredPerson: (id: string) => Promise<void>;
  refreshAdminData: () => Promise<void>;
  retrySessionRestore: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const accountToRegisteredPerson = (user: User): RegisteredPerson => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  department: user.department,
  enrollmentNo: user.enrollmentNo,
  employeeId: user.employeeId,
  semester: user.semester,
  course: user.course,
  subjects: user.subjects,
  phone: user.phone,
  createdAt: user.createdAt,
  isVerified: true,
});

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [authStep, setAuthStep] = useState<AuthStep>('loading');
  const [currentUser, setCurrentUserState] = useState<User | null>(null);
  const [isDemoSession, setIsDemoSession] = useState(false);
  const [registeredPersons, setRegisteredPersons] = useState<RegisteredPerson[]>([]);
  const [registeredUsers, setRegisteredUsers] = useState<User[]>([]);
  const [otpEmail, setOtpEmail] = useState('');
  const [pendingSignup, setPendingSignup] = useState<RegisteredPerson | null>(null);
  const [verifiedOtpCode, setVerifiedOtpCode] = useState('');

  const setCurrentUser = useCallback((user: User) => {
    setCurrentUserState(user);
  }, []);

  const activateDemoSession = useCallback((role: UserRole) => {
    if (!DEMO_ENABLED) return;
    const demoUser = DEMO_USERS[role];
    try {
      sessionStorage.setItem(DEMO_ROLE_STORAGE_KEY, role);
    } catch {
      // ignore storage errors
    }
    tokenStore.set(`demo-token-${role}`);
    setIsDemoSession(true);
    setCurrentUserState(demoUser);
    if (role === 'admin') {
      setRegisteredPersons(DEMO_REGISTERED_PERSONS);
      setRegisteredUsers(Object.values(DEMO_USERS));
    } else {
      setRegisteredPersons([]);
      setRegisteredUsers([]);
    }
    setAuthStep('authenticated');
  }, []);

  const loadAdminData = useCallback(async () => {
    const [personsResult, usersResult] = await Promise.allSettled([
      api.users.listRegisteredPersons(),
      api.users.listRegisteredUsers(),
    ]);

    if (usersResult.status === 'fulfilled') {
      setRegisteredUsers(usersResult.value);
    }

    if (personsResult.status === 'fulfilled') {
      setRegisteredPersons(personsResult.value);
      return;
    }

    if (usersResult.status === 'fulfilled') {
      setRegisteredPersons(usersResult.value.map(accountToRegisteredPerson));
    }
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'admin') return;
    if (isDemoSession) return;
    await loadAdminData();
  }, [currentUser, isDemoSession, loadAdminData]);

  const retrySessionRestore = useCallback(async () => {
    setAuthStep('loading');
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const { user } = await api.auth.refresh();
        setIsDemoSession(false);
        setCurrentUserState(user);
        setAuthStep('authenticated');
        if (user.role === 'admin') void loadAdminData();
        return;
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          tokenStore.clear();
          setCurrentUserState(null);
          setAuthStep(window.location.hash.startsWith('#/apply') ? 'apply' : 'landing');
          return;
        }
        if (attempt < 2) await new Promise((resolve) => window.setTimeout(resolve, 450 * (attempt + 1)));
      }
    }
    setAuthStep('restore_error');
  }, [loadAdminData]);

  useEffect(() => {
    const init = async () => {
      try {
        const storedDemoRole = sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY) as UserRole | null;
        if (DEMO_ENABLED && storedDemoRole && DEMO_USERS[storedDemoRole]) {
          activateDemoSession(storedDemoRole);
          return;
        }
      } catch {
        // ignore storage errors
      }

      await retrySessionRestore();
    };

    void init();
  }, [activateDemoSession, retrySessionRestore]);

  const login = useCallback(async (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();

    try {
      const response = await api.auth.login({ email: normalized, password });
      try {
        sessionStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
      } catch {
        // ignore
      }
      setIsDemoSession(false);
      tokenStore.set(response.accessToken);
      setCurrentUserState(response.user);
      setAuthStep('authenticated');

      if (response.user.role === 'admin') {
        await loadAdminData();
      }

      return { success: true, message: response.message };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Invalid credentials or server unreachable',
      };
    }
  }, [activateDemoSession, loadAdminData]);

  const loginAsDemoRole = useCallback((role: UserRole) => {
    activateDemoSession(role);
  }, [activateDemoSession]);

  const startSignup = useCallback(async (email: string, identifier: string) => {
    try {
      const response = await api.auth.startSignup({ email, identifier });
      setOtpEmail(response.otpEmail);
      setPendingSignup(response.person);
      setAuthStep('otp');

      return { success: true, message: response.message, person: response.person };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Signup failed',
      };
    }
  }, []);

  const verifyOTPOnly = useCallback(async (code: string) => {
    try {
      if (!otpEmail) {
        return { success: false, message: 'Session expired. Please try signing up again.' };
      }

      await api.auth.verifyOtpOnly({ email: otpEmail, code });
      setVerifiedOtpCode(code);
      setAuthStep('password');

      return { success: true, message: 'OTP verified!' };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'OTP verification failed',
      };
    }
  }, [otpEmail]);

  const completeSignup = useCallback(async (password: string) => {
    try {
      if (!otpEmail || !verifiedOtpCode) {
        return { success: false, message: 'Session expired. Please try signing up again.' };
      }

      const response = await api.auth.verifySignup({ email: otpEmail, code: verifiedOtpCode, password });
      setIsDemoSession(false);
      tokenStore.set(response.accessToken);
      setCurrentUserState(response.user);
      setPendingSignup(null);
      setOtpEmail('');
      setVerifiedOtpCode('');
      setAuthStep('authenticated');

      if (response.user.role === 'admin') {
        await loadAdminData();
      }

      return { success: true, message: response.message };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Account creation failed',
      };
    }
  }, [otpEmail, verifiedOtpCode, loadAdminData]);

  const resendOTP = useCallback(async () => {
    if (!otpEmail) return;
    await api.auth.resendSignupOtp({ email: otpEmail });
  }, [otpEmail]);

  const logout = useCallback(() => {
    if (!isDemoSession) {
      void api.auth.logout().catch(() => {});
    }
    try {
      sessionStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
    } catch {
      // ignore
    }
    tokenStore.clear();
    setIsDemoSession(false);
    setCurrentUserState(null);
    setRegisteredPersons([]);
    setRegisteredUsers([]);
    setAuthStep('landing');
    setOtpEmail('');
    setPendingSignup(null);
    setVerifiedOtpCode('');
  }, [isDemoSession]);

  const logoutAllDevices = useCallback(async () => {
    const result = isDemoSession
      ? { success: true, revokedSessions: 1 }
      : await api.auth.logoutAll();
    logout();
    return result;
  }, [isDemoSession, logout]);

  const uploadPersons = useCallback(async (persons: RegisteredPerson[]) => {
    if (isDemoSession) {
      const existingEmails = new Set(registeredPersons.map((p) => p.email.toLowerCase()));
      const duplicates: string[] = [];
      const toAdd: RegisteredPerson[] = [];
      persons.forEach((p) => {
        if (existingEmails.has(p.email.toLowerCase())) {
          duplicates.push(p.email);
        } else {
          existingEmails.add(p.email.toLowerCase());
          toAdd.push({ ...p, createdAt: p.createdAt ?? new Date().toISOString() });
        }
      });
      setRegisteredPersons((prev) => [...toAdd, ...prev]);
      return { count: toAdd.length, errors: [], duplicates };
    }

    const response = await api.users.uploadRegisteredPersons(persons);
    await refreshAdminData();
    return {
      count: response.count,
      errors: response.errors ?? [],
      duplicates: response.duplicates,
    };
  }, [isDemoSession, registeredPersons, refreshAdminData]);

  const addRegisteredPersonLocal = useCallback((person: RegisteredPerson) => {
    setRegisteredPersons((prev) => [{ ...person, createdAt: person.createdAt ?? new Date().toISOString() }, ...prev]);
  }, []);

  const updateRegisteredPersonLocal = useCallback((id: string, updates: Partial<RegisteredPerson>) => {
    setRegisteredPersons((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  }, []);

  const removeRegisteredPerson = useCallback(async (id: string) => {
    if (!isDemoSession) {
      await api.users.removeRegisteredPerson(id);
    }
    setRegisteredPersons((prev) => prev.filter((person) => person.id !== id));
  }, [isDemoSession]);

  const updateProfile = useCallback(async (updates: { name?: string; email?: string; phone?: string; bio?: string; officeLocation?: string }) => {
    if (isDemoSession && currentUser) {
      const next: User = { ...currentUser, ...updates };
      setCurrentUserState(next);
      return next;
    }

    const updatedUser = await api.profile.update(updates);
    setCurrentUserState(updatedUser);

    if (updatedUser.role === 'admin') {
      await refreshAdminData();
    }

    return updatedUser;
  }, [isDemoSession, currentUser, refreshAdminData]);

  return (
    <AuthContext.Provider
      value={{
        authStep,
        currentUser,
        isDemoSession,
        registeredPersons,
        registeredUsers,
        otpEmail,
        pendingSignup,
        verifiedOtpCode,
        login,
        loginAsDemoRole,
        startSignup,
        verifyOTPOnly,
        completeSignup,
        resendOTP,
        logout,
        logoutAllDevices,
        setAuthStep,
        setCurrentUser,
        updateProfile,
        uploadPersons,
        addRegisteredPersonLocal,
        updateRegisteredPersonLocal,
        removeRegisteredPerson,
        refreshAdminData,
        retrySessionRestore,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
