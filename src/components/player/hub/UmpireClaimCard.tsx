import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { KeyRound } from 'lucide-react';
import { DynamicButton } from '@/components/ui/DynamicButton';

export function UmpireClaimCard() {
  const [pin, setPin] = useState('');

  const handleClaim = async () => {
    if (!pin || pin.length !== 6) {
      alert('Invalid PIN');
      return;
    }
    const res = await fetch('/api/player/umpire/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    });
    const d = await res.json();
    if (d.success) {
      window.location.href = `/team/umpire/${d.tournamentId}/${d.matchId}`;
    } else {
      alert(d.error || 'Failed to claim match');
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
      <div style={{ display: 'flex', gap: '12px' }}>
        <input
          type="text"
          id="umpire-pin-input"
          placeholder="000000"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          style={{
            flex: 1,
            background: 'rgba(0,0,0,0.4)',
            border: '1px solid rgba(210,168,255,0.2)',
            borderRadius: '8px',
            padding: '12px',
            color: '#fff',
            fontSize: '1.2rem',
            letterSpacing: '4px',
            textAlign: 'center',
            outline: 'none',
          }}
        />
        <DynamicButton
          variant="secondary"
          style={{ borderColor: '#d2a8ff', color: '#d2a8ff' }}
          onClick={handleClaim}
        >
          Claim
        </DynamicButton>
      </div>
    </motion.div>
  );
}
