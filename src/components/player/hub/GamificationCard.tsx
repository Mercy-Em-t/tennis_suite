import React from 'react';
import { motion } from 'framer-motion';
import { Medal, Zap } from 'lucide-react';

interface GamificationCardProps {
  globalXp: number;
  level: number;
  nextThreshold: number;
  progress: number;
  badges: string[];
}

export function GamificationCard({
  globalXp,
  level,
  nextThreshold,
  progress,
  badges,
}: GamificationCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.1 }}
      style={{
        background: 'rgba(255,255,255,0.02)',
        border: '1px solid var(--card-border)',
        borderRadius: '16px',
        padding: '24px',
      }}
    >
      <h3
        style={{
          margin: '0 0 24px 0',
          color: 'var(--text-main)',
          fontSize: '1.2rem',
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <Zap size={20} color="var(--accent)" />
        Gamification Status
      </h3>

      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'baseline', gap: '8px' }}>
          <span
            style={{
              fontSize: '3.5rem',
              fontWeight: 900,
              color: '#fff',
              letterSpacing: '-0.05em',
            }}
          >
            {globalXp}
          </span>
          <span style={{ color: 'var(--accent)', fontWeight: 600, fontSize: '1.2rem' }}>
            XP
          </span>
        </div>
        <div
          style={{
            color: 'var(--text-muted)',
            fontSize: '0.9rem',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
          }}
        >
          Level <span style={{ color: '#fff', fontWeight: 700 }}>{level}</span>
        </div>
      </div>

      <div
        style={{
          marginBottom: '8px',
          background: 'rgba(0,0,0,0.5)',
          height: '12px',
          borderRadius: '6px',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            bottom: 0,
            background: 'linear-gradient(90deg, var(--primary), var(--accent))',
            borderRadius: '6px',
          }}
        />
      </div>
      <p
        style={{
          textAlign: 'right',
          margin: 0,
          color: 'var(--text-muted)',
          fontSize: '0.8rem',
        }}
      >
        {nextThreshold - globalXp} XP to Level {level + 1}
      </p>

      <div style={{ marginTop: '32px' }}>
        <p
          style={{
            fontSize: '0.85rem',
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            marginBottom: '16px',
            fontWeight: 700,
          }}
        >
          Earned Badges
        </p>
        {badges.length === 0 ? (
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            No badges yet. Play matches to earn them!
          </p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            {badges.map((badge, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'rgba(255,255,255,0.05)',
                  padding: '8px 12px',
                  borderRadius: '20px',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <Medal size={16} color="gold" />
                <span style={{ fontSize: '0.85rem', color: '#fff', fontWeight: 500 }}>
                  {badge}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
