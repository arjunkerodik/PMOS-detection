import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { PredictResponse } from '@/services/api';
import {
  AppNotification,
  UserProfile,
  clearUserProfile,
  dispatchNotification,
  loadNotifications,
  loadUserProfile,
  saveUserProfile,
} from '@/services/notifications';

export interface PatientData {
  age: number;
  weight: number;
  symptoms: string;
}

interface ScreeningContextType {
  result: PredictResponse | null;
  imageUri: string | null;
  patientData: PatientData | null;
  setSessionResult: (result: PredictResponse, imageUri: string, patient: PatientData) => void;
  clearSession: () => void;
  user: UserProfile | null;
  isAuthLoading: boolean;
  notifications: AppNotification[];
  loginUser: (name: string, phone: string) => Promise<AppNotification>;
  logoutUser: () => Promise<void>;
  sendUserNotification: (
    type: AppNotification['type'],
    title: string,
    message: string
  ) => Promise<AppNotification | null>;
}

const ScreeningContext = createContext<ScreeningContextType | undefined>(undefined);

/**
 * ScreeningProvider holds diagnostic results strictly in device RAM
 * (zero disk persistence for scans) and manages the logged-in user profile & notifications.
 */
export function ScreeningProvider({ children }: { children: ReactNode }) {
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [patientData, setPatientData] = useState<PatientData | null>(null);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [savedUser, savedNotifs] = await Promise.all([
        loadUserProfile(),
        loadNotifications(),
      ]);
      if (mounted) {
        setUser(savedUser);
        setNotifications(savedNotifs);
        setIsAuthLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const setSessionResult = (
    newResult: PredictResponse,
    newImageUri: string,
    newPatient: PatientData
  ) => {
    setResult(newResult);
    setImageUri(newImageUri);
    setPatientData(newPatient);
  };

  const clearSession = () => {
    setResult(null);
    setImageUri(null);
    setPatientData(null);
  };

  const sendUserNotification = async (
    type: AppNotification['type'],
    title: string,
    message: string,
    overrideUser?: UserProfile
  ): Promise<AppNotification | null> => {
    const target = overrideUser || user;
    if (!target) return null;
    const item = await dispatchNotification({
      name: target.name,
      phone: target.phone,
      type,
      title,
      message,
    });
    setNotifications((prev) => [item, ...prev].slice(0, 25));
    return item;
  };

  const loginUser = async (name: string, phone: string): Promise<AppNotification> => {
    const profile: UserProfile = {
      name: name.trim(),
      phone: phone.trim(),
      loggedInAt: Date.now(),
    };
    await saveUserProfile(profile);
    setUser(profile);
    const notif = await dispatchNotification({
      name: profile.name,
      phone: profile.phone,
      type: 'welcome',
      title: `Welcome, ${profile.name}!`,
      message: `Notifications are now active for ${profile.phone}. You'll receive period alerts, screening updates, and PCOS wellness reminders.`,
    });
    setNotifications((prev) => [notif, ...prev].slice(0, 25));
    return notif;
  };

  const logoutUser = async () => {
    await clearUserProfile();
    setUser(null);
    clearSession();
  };

  return (
    <ScreeningContext.Provider
      value={{
        result,
        imageUri,
        patientData,
        setSessionResult,
        clearSession,
        user,
        isAuthLoading,
        notifications,
        loginUser,
        logoutUser,
        sendUserNotification,
      }}
    >
      {children}
    </ScreeningContext.Provider>
  );
}

export function useScreening() {
  const ctx = useContext(ScreeningContext);
  if (!ctx) {
    throw new Error('useScreening must be used within a ScreeningProvider');
  }
  return ctx;
}
