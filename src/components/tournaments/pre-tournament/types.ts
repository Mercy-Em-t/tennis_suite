import type React from 'react';

export interface PreTournamentProps {
  tournament: any;
  stats: any;
  updateTournament: (updates: any) => Promise<void>;
  mutate: () => void;
}

export const PHASE_LABELS: Record<string, string> = {
  PRE_REGISTRATION: 'UPCOMING REGISTRATION',
  EARLY: 'REGISTRATION OPEN',
  LATE: 'LATE REGISTRATION',
  CLOSED: 'REGISTRATION CLOSED',
};

export const PHASE_VARIANTS: Record<string, 'success' | 'warning' | 'default'> = {
  PRE_REGISTRATION: 'warning',
  EARLY: 'success',
  LATE: 'warning',
  CLOSED: 'default',
};

export const PRE_TOURNAMENT_STYLES = {
  navItem: (active: boolean, unlocked: boolean): React.CSSProperties => ({
    padding: '12px 16px',
    borderRadius: '8px',
    cursor: unlocked ? 'pointer' : 'not-allowed',
    background: active ? 'rgba(88,166,255,0.1)' : 'transparent',
    borderLeft: active ? '3px solid #58a6ff' : '3px solid transparent',
    color: active ? '#fff' : unlocked ? '#c9d1d9' : '#484f58',
    fontWeight: active ? 600 : 400,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTop: 'none',
    borderRight: 'none',
    borderBottom: 'none',
  }),
  card: {
    background: '#161b22',
    border: '1px solid rgba(255,255,255,0.08)',
    padding: '32px',
    marginBottom: '24px',
  } as React.CSSProperties,
  h2: {
    margin: '0 0 24px',
    fontSize: '1.4rem',
    color: '#fff',
  } as React.CSSProperties,
  label: {
    display: 'block',
    marginBottom: '8px',
    fontSize: '0.85rem',
    color: '#8b949e',
    fontWeight: 600,
  } as React.CSSProperties,
  input: {
    width: '100%',
    padding: '10px',
    background: '#0d1117',
    border: '1px solid rgba(255,255,255,0.1)',
    color: '#fff',
    borderRadius: '6px',
    marginBottom: '16px',
    outline: 'none',
  } as React.CSSProperties,
  teamGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))',
    gap: '16px',
    marginTop: '16px',
  } as React.CSSProperties,
  teamCard: {
    background: '#161b22',
    border: '1px solid rgba(255,255,255,0.06)',
    padding: '18px',
  } as React.CSSProperties,
};
