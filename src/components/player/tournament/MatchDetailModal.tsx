'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { User, PlayCircle, Activity, Share2 } from 'lucide-react';

interface MatchDetailModalProps {
  match: any;
  onClose: () => void;
}

export function MatchDetailModal({ match, onClose }: MatchDetailModalProps) {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.8)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#0d1117',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '16px',
          padding: '32px',
          width: '500px',
          maxWidth: '90%',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '24px',
          }}
        >
          <h3
            style={{
              margin: 0,
              color: '#f0f6fc',
              fontSize: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <User color="var(--primary)" />
            {match.opponent}
          </h3>
          <Badge variant="default">Trust: 98</Badge>
        </div>

        <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
          <div
            style={{
              flex: 1,
              background: 'rgba(255,255,255,0.02)',
              padding: '16px',
              borderRadius: '8px',
              textAlign: 'center',
              border: '1px solid rgba(255,255,255,0.05)',
            }}
          >
            <div
              style={{
                fontSize: '0.85rem',
                color: '#8b949e',
                textTransform: 'uppercase',
                marginBottom: '8px',
              }}
            >
              Head-to-Head
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#fff' }}>0 - 0</div>
          </div>
          <div
            style={{
              flex: 1,
              background: 'rgba(255,255,255,0.02)',
              padding: '16px',
              borderRadius: '8px',
              textAlign: 'center',
              border: '1px solid rgba(255,255,255,0.05)',
            }}
          >
            <div
              style={{
                fontSize: '0.85rem',
                color: '#8b949e',
                textTransform: 'uppercase',
                marginBottom: '8px',
              }}
            >
              Win Rate
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#3fb950' }}>75%</div>
          </div>
          <div
            style={{
              flex: 1,
              background: 'rgba(255,255,255,0.02)',
              padding: '16px',
              borderRadius: '8px',
              textAlign: 'center',
              border: '1px solid rgba(255,255,255,0.05)',
            }}
          >
            <div
              style={{
                fontSize: '0.85rem',
                color: '#8b949e',
                textTransform: 'uppercase',
                marginBottom: '8px',
              }}
            >
              Recent Form
            </div>
            <div
              style={{
                fontSize: '1rem',
                fontWeight: 800,
                color: '#f0f6fc',
                display: 'flex',
                gap: '4px',
                justifyContent: 'center',
              }}
            >
              <span style={{ color: '#3fb950' }}>W</span>-<span style={{ color: '#3fb950' }}>W</span>
              -<span style={{ color: '#f85149' }}>L</span>-<span style={{ color: '#3fb950' }}>W</span>
            </div>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.1)',
            paddingTop: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#8b949e' }}>Stage</span>
            <span style={{ color: '#f0f6fc', fontWeight: 600 }}>{match.stage}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#8b949e' }}>Court Assignment</span>
            <span style={{ color: '#f0f6fc', fontWeight: 600 }}>{match.court?.name || 'TBA'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#8b949e' }}>Status</span>
            <span style={{ color: '#f0f6fc', fontWeight: 600 }}>
              {match.status.replace('_', ' ')}
            </span>
          </div>
        </div>

        {match.status === 'COMPLETED' && (
          <div
            style={{
              borderTop: '1px solid rgba(255,255,255,0.1)',
              paddingTop: '24px',
              marginTop: '24px',
              display: 'flex',
              gap: '12px',
            }}
          >
            <Button
              variant="secondary"
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              <PlayCircle size={16} /> Watch Highlights
            </Button>
            <Button
              variant="secondary"
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              <Activity size={16} /> Detailed Stats
            </Button>
          </div>
        )}

        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.1)',
            paddingTop: '24px',
            marginTop: '24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              style={{
                background: '#3b5998',
                border: 'none',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                color: '#fff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              f
            </button>
            <button
              style={{
                background: '#1da1f2',
                border: 'none',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                color: '#fff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Share2 size={18} />
            </button>
          </div>
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
