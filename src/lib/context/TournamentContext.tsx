'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'delegate_active_tournament_id';

interface TournamentContextType {
  activeTournamentId: string | null;
  setActiveTournamentId: (id: string | null) => void;
}

const TournamentContext = createContext<TournamentContextType>({
  activeTournamentId: null,
  setActiveTournamentId: () => {},
});

export function TournamentProvider({ children }: { children: React.ReactNode }) {
  const [activeTournamentId, setActiveTournamentIdState] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const timer = setTimeout(() => setActiveTournamentIdState(saved), 0);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, []);

  const setActiveTournamentId = useCallback((id: string | null) => {
    setActiveTournamentIdState(id);
    try {
      if (id) {
        window.sessionStorage.setItem(STORAGE_KEY, id);
      } else {
        window.sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch {}
  }, []);

  return (
    <TournamentContext.Provider value={{ activeTournamentId, setActiveTournamentId }}>
      {children}
    </TournamentContext.Provider>
  );
}

export function useTournamentContext() {
  return useContext(TournamentContext);
}
