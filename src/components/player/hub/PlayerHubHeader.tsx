import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Bell } from 'lucide-react';
import { PlayerHubUser } from '@/lib/player/hubHelpers';

interface PlayerHubHeaderProps {
  user: PlayerHubUser;
  isSandbox: boolean;
  onToggleSandbox: () => void;
}

export function PlayerHubHeader({
  user,
  isSandbox,
  onToggleSandbox,
}: PlayerHubHeaderProps) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        paddingBottom: '24px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        <Link
          href="/app/dashboards/player/profile"
          style={{
            cursor: 'pointer',
            display: 'block',
            transition: 'transform 0.2s',
            ...({ ':hover': { transform: 'scale(1.05)' } } as any),
          }}
        >
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '2px solid rgba(255,255,255,0.1)',
              }}
            />
          ) : (
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.5rem',
                fontWeight: 800,
                color: '#000',
              }}
            >
              {user.name.charAt(0).toUpperCase()}
            </div>
          )}
        </Link>
        <div>
          <h1
            style={{
              fontSize: '3rem',
              fontWeight: 800,
              margin: '0 0 8px 0',
              background: 'linear-gradient(90deg, #fff, var(--text-muted))',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em',
            }}
          >
            Player Hub
          </h1>
          <p
            style={{
              fontSize: '1.2rem',
              color: 'var(--primary)',
              margin: 0,
              fontWeight: 500,
            }}
          >
            Welcome back, {user.name}
          </p>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div
          style={{
            background: 'rgba(210,168,255,0.05)',
            border: '1px solid rgba(210,168,255,0.2)',
            padding: '6px 12px',
            borderRadius: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span
            style={{
              fontSize: '0.75rem',
              color: '#d2a8ff',
              fontWeight: 700,
              letterSpacing: '1px',
            }}
          >
            SANDBOX
          </span>
          <button
            onClick={onToggleSandbox}
            style={{
              width: '36px',
              height: '20px',
              borderRadius: '10px',
              background: isSandbox ? '#d2a8ff' : 'rgba(255,255,255,0.1)',
              position: 'relative',
              border: 'none',
              cursor: 'pointer',
              transition: 'background 0.3s',
              padding: 0,
            }}
          >
            <motion.div
              layout
              initial={false}
              animate={{ x: isSandbox ? 18 : 2 }}
              style={{
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                background: '#fff',
                position: 'absolute',
                top: '2px',
              }}
            />
          </button>
        </div>
        <button
          style={{
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '50%',
            width: '48px',
            height: '48px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#f0f6fc',
            cursor: 'pointer',
            position: 'relative',
          }}
        >
          <Bell size={20} />
          <span
            style={{
              position: 'absolute',
              top: '10px',
              right: '12px',
              width: '8px',
              height: '8px',
              background: '#f85149',
              borderRadius: '50%',
              border: '2px solid #0d1117',
            }}
          ></span>
        </button>
      </div>
    </motion.header>
  );
}
