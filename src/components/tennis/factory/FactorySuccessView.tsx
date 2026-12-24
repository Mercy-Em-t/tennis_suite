import React from 'react';

interface FactorySuccessViewProps {
  onManageTournament: () => void;
  onViewPublicProfile: () => void;
}

export function FactorySuccessView({
  onManageTournament,
  onViewPublicProfile,
}: FactorySuccessViewProps) {
  return (
    <div
      style={{
        textAlign: 'center',
        padding: '40px 20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '24px',
      }}
    >
      <div style={{ fontSize: '4rem' }}>🎉</div>
      <div>
        <h3 style={{ margin: '0 0 8px 0', fontSize: '1.5rem', color: '#fff' }}>
          Tournament Provisioned!
        </h3>
        <p style={{ color: '#8b949e', margin: 0 }}>
          Your new tournament is ready to be managed.
        </p>
      </div>
      <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
        <button
          onClick={onManageTournament}
          style={{
            background: '#238636',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            padding: '12px 24px',
            fontSize: '1rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Manage Tournament
        </button>
        <button
          onClick={onViewPublicProfile}
          style={{
            background: '#21262d',
            color: '#c9d1d9',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '8px',
            padding: '12px 24px',
            fontSize: '1rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          View Public Profile
        </button>
      </div>
    </div>
  );
}
