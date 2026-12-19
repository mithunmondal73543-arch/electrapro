import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ExperienceMode } from '../types/index.ts';

const EXPERIENCE_MODE_STORAGE_KEY = 'electrapro-experience-mode';

interface ExperienceModeContextValue {
  mode: ExperienceMode;
  setMode: (mode: ExperienceMode) => void;
  toggleMode: () => void;
  isHomeMode: boolean;
  isProfessionalMode: boolean;
}

const ExperienceModeContext = createContext<ExperienceModeContextValue | null>(null);

function readInitialExperienceMode(): ExperienceMode {
  try {
    const saved = localStorage.getItem(EXPERIENCE_MODE_STORAGE_KEY);
    if (saved === 'home' || saved === 'professional') {
      return saved;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return 'home';
}

export function ExperienceModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ExperienceMode>(readInitialExperienceMode);

  useEffect(() => {
    try {
      localStorage.setItem(EXPERIENCE_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage write errors
    }
  }, [mode]);

  const setMode = useCallback((nextMode: ExperienceMode) => {
    setModeState(nextMode);
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => (prev === 'home' ? 'professional' : 'home'));
  }, []);

  const value = useMemo<ExperienceModeContextValue>(
    () => ({
      mode,
      setMode,
      toggleMode,
      isHomeMode: mode === 'home',
      isProfessionalMode: mode === 'professional',
    }),
    [mode, setMode, toggleMode]
  );

  return (
    <ExperienceModeContext.Provider value={value}>{children}</ExperienceModeContext.Provider>
  );
}

export function useExperienceMode(): ExperienceModeContextValue {
  const ctx = useContext(ExperienceModeContext);
  if (!ctx) {
    throw new Error('useExperienceMode must be used within an ExperienceModeProvider');
  }
  return ctx;
}
