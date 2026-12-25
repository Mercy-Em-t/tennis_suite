'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { DynamicButton } from '@/components/ui/DynamicButton';

export default function UmpireClaimPage() {
  const router = useRouter();
  const [tournamentId, setTournamentId] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPin = pin.trim().toUpperCase();
    const cleanedTournamentId = tournamentId.trim();

    if (cleanedPin.length !== 6) {
      setError('PIN must be exactly 6 characters.');
      return;
    }
    if (!cleanedTournamentId) {
      setError('Tournament ID is required.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/player/umpire/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: cleanedPin, tournamentId: cleanedTournamentId }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        router.push(`/app/dashboards/player/umpire/${data.tournamentId}/${data.matchId}`);
      } else {
        setError(data.error || 'Failed to claim match. Invalid PIN or Tournament ID.');
      }
    } catch {
      setError('A network error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const canSubmit = !loading && pin.trim().length === 6 && tournamentId.trim().length > 0;

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0d1117',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 24px',
        fontFamily: 'var(--font-inter)',
      }}
    >
      <div style={{ width: '100%', maxWidth: '460px' }}>
        <div style={{ marginBottom: '20px' }}>
          <Link
            href="/app/dashboards/player"
            style={{
              color: '#58a6ff',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '0.9rem',
              fontWeight: 600,
            }}
          >
            ← Back to Global Hub
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: '#161b22',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '16px',
            padding: '32px',
            boxShadow: '0 24px 48px rgba(0,0,0,0.45)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '4px',
              background: 'linear-gradient(90deg, #58a6ff, #d2a8ff)',
            }}
          />

          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'rgba(88,166,255,0.12)',
                border: '1px solid rgba(88,166,255,0.28)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                fontSize: '1.75rem',
              }}
            >
              🎾
            </div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fff', margin: '0 0 8px' }}>
              Claim Umpire Terminal
            </h1>
            <p style={{ color: '#8b949e', fontSize: '0.9rem', lineHeight: 1.5, margin: 0 }}>
              Enter the Tournament ID and the 6-digit match PIN provided by your Referee.
            </p>
          </div>

          <form onSubmit={handleClaim} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label
                htmlFor="umpire-tournament-id"
                style={{
                  display: 'block',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#8b949e',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  marginBottom: '8px',
                }}
              >
                Tournament ID
              </label>
              <input
                id="umpire-tournament-id"
                type="text"
                value={tournamentId}
                onChange={(e) => setTournamentId(e.target.value)}
                placeholder="e.g. cm2h8x..."
                required
                style={{
                  width: '100%',
                  background: '#0d1117',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  padding: '12px 14px',
                  color: '#f0f6fc',
                  fontSize: '0.95rem',
                  fontFamily: 'monospace',
                  outline: 'none',
                }}
              />
            </div>

            <div>
              <label
                htmlFor="umpire-match-pin"
                style={{
                  display: 'block',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#8b949e',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  marginBottom: '8px',
                }}
              >
                Match PIN
              </label>
              <input
                id="umpire-match-pin"
                type="text"
                value={pin}
                onChange={(e) => setPin(e.target.value.toUpperCase())}
                placeholder="6-DIGIT PIN"
                maxLength={6}
                required
                style={{
                  width: '100%',
                  background: '#0d1117',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  padding: '14px',
                  color: '#f0f6fc',
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  letterSpacing: '0.2em',
                  textAlign: 'center',
                  fontFamily: 'monospace',
                  textTransform: 'uppercase',
                  outline: 'none',
                }}
              />
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                style={{
                  background: 'rgba(248,81,73,0.1)',
                  border: '1px solid rgba(248,81,73,0.3)',
                  color: '#f85149',
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '0.875rem',
                  textAlign: 'center',
                }}
              >
                {error}
              </motion.div>
            )}

            <DynamicButton
              type="submit"
              variant="primary"
              disabled={!canSubmit}
              style={{
                width: '100%',
                justifyContent: 'center',
                marginTop: '4px',
                opacity: canSubmit ? 1 : 0.6,
              }}
            >
              {loading ? 'Authenticating...' : 'Access Terminal →'}
            </DynamicButton>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
