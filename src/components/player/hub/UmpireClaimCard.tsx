import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { KeyRound } from 'lucide-react';
import { DynamicButton } from '@/components/ui/DynamicButton';

interface UmpireClaimCardProps {
  defaultTournamentId?: string;
}

export function UmpireClaimCard({ defaultTournamentId }: UmpireClaimCardProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleClaim = async () => {
    const cleanedPin = pin.trim().toUpperCase();
    if (cleanedPin.length !== 6) {
      setError('Enter a 6-character match PIN.');
      return;
    }
    if (!defaultTournamentId) {
      window.location.href = '/app/dashboards/player/umpire';
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/player/umpire/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: cleanedPin, tournamentId: defaultTournamentId }),
      });
      const d = await res.json();
      if (res.ok && d.success) {
        window.location.href = `/app/dashboards/player/umpire/${d.tournamentId}/${d.matchId}`;
      } else {
        setError(d.error || 'Failed to claim match. Check your PIN.');
      }
    } catch {
      setError('Network error while claiming match.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      style={{
        background:
          'linear-gradient(145deg, rgba(210,168,255,0.1) 0%, rgba(210,168,255,0.02) 100%)',
        border: '1px solid rgba(210,168,255,0.3)',
        borderRadius: '16px',
        padding: '24px',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '12px',
        }}
      >
        <div
          style={{
            background: 'rgba(210,168,255,0.2)',
            padding: '8px',
            borderRadius: '8px',
          }}
        >
          <KeyRound size={20} color="#d2a8ff" />
        </div>
        <h3 style={{ margin: 0, color: '#d2a8ff', fontSize: '1.2rem', fontWeight: 700 }}>
          Assigned as Umpire?
        </h3>
      </div>
      <p
        style={{
          color: 'var(--text-muted)',
          fontSize: '0.9rem',
          marginBottom: '20px',
          lineHeight: 1.5,
        }}
      >
        Enter the 6-digit PIN provided by your referee to securely access the scoring
        terminal.
      </p>
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <input
          type="text"
          id="umpire-pin-input"
          placeholder="000000"
          maxLength={6}
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.toUpperCase());
            if (error) setError('');
          }}
          style={{
            flex: 1,
            minWidth: 0,
            background: 'rgba(0,0,0,0.4)',
            border: '1px solid rgba(210,168,255,0.2)',
            borderRadius: '8px',
            padding: '12px',
            color: '#fff',
            fontSize: '1.1rem',
            letterSpacing: '4px',
            textAlign: 'center',
            outline: 'none',
          }}
        />
        <DynamicButton
          variant="secondary"
          disabled={loading}
          style={{
            borderColor: '#d2a8ff',
            color: '#d2a8ff',
            padding: '0 20px',
            flexShrink: 0,
            height: '48px',
          }}
          onClick={handleClaim}
        >
          {loading ? '...' : 'Claim'}
        </DynamicButton>
      </div>
      {error && (
        <p style={{ color: '#f85149', fontSize: '0.82rem', marginTop: '10px', marginBottom: 0 }}>
          {error}
        </p>
      )}
      <div style={{ marginTop: '14px' }}>
        <Link
          href="/app/dashboards/player/umpire"
          style={{ color: '#d2a8ff', fontSize: '0.82rem', textDecoration: 'none' }}
        >
          Open Full Umpire Terminal →
        </Link>
      </div>
    </motion.div>
  );
}
