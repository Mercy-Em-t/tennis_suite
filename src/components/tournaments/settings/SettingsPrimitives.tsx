import React from 'react';

export interface FieldProps {
  label: string;
  hint?: string;
  children: React.ReactNode;
}

export function Field({ label, hint, children }: FieldProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <label
        style={{
          fontSize: '0.82rem',
          fontWeight: 600,
          color: '#8b949e',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
        }}
      >
        {label}
      </label>
      {children}
      {hint && <span style={{ fontSize: '0.75rem', color: '#6e7681' }}>{hint}</span>}
    </div>
  );
}

export const inputStyle: React.CSSProperties = {
  background: '#0d1117',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '7px',
  padding: '10px 14px',
  color: '#f0f6fc',
  fontSize: '0.9rem',
  outline: 'none',
  width: '100%',
  boxSizing: 'border-box',
  transition: 'border-color 0.15s ease',
};

export const selectStyle: React.CSSProperties = {
  ...inputStyle,
  cursor: 'pointer',
  appearance: 'none',
};

export interface SectionProps {
  title: string;
  color?: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export function Section({
  title,
  color = '#58a6ff',
  isOpen,
  onToggle,
  children,
}: SectionProps) {
  return (
    <div style={{ marginBottom: '8px' }}>
      <button
        onClick={onToggle}
        style={{
          width: '100%',
          background: '#161b22',
          border: `1px solid ${isOpen ? color : 'rgba(255,255,255,0.08)'}`,
          borderLeft: `4px solid ${color}`,
          borderRadius: '8px',
          padding: '16px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'pointer',
          color: '#fff',
        }}
      >
        <span
          style={{
            fontSize: '0.9rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            color,
          }}
        >
          {title}
        </span>
        <span>{isOpen ? '▲' : '▼'}</span>
      </button>
      {isOpen && (
        <div
          style={{
            padding: '24px',
            background: '#0d1117',
            border: '1px solid rgba(255,255,255,0.05)',
            borderTop: 'none',
            borderBottomLeftRadius: '8px',
            borderBottomRightRadius: '8px',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: '18px',
            }}
          >
            {children}
          </div>
        </div>
      )}
    </div>
  );
}
