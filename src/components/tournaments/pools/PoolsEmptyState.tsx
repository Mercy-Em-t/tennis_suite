'use client';

import React from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface PoolsEmptyStateProps {
  selectedCategory: string;
  numPools: number;
  onChangeNumPools: (count: number) => void;
  generating: boolean;
  generationLimitReached: boolean;
  onGenerate: () => void;
}

export function PoolsEmptyState({
  selectedCategory,
  numPools,
  onChangeNumPools,
  generating,
  generationLimitReached,
  onGenerate,
}: PoolsEmptyStateProps) {
  return (
    <Card
      style={{
        background: '#161b22',
        padding: '48px',
        textAlign: 'center',
        border: '1px dashed rgba(255,255,255,0.2)',
      }}
    >
      <h3 style={{ fontSize: '1.5rem', marginBottom: '16px' }}>
        No pools generated for {selectedCategory}
      </h3>
      <p
        style={{
          color: '#8b949e',
          marginBottom: '24px',
          maxWidth: '600px',
          margin: '0 auto 24px',
        }}
      >
        The auto-generation system uses a <strong>Serpentine Algorithm</strong> to seed players
        based on global XP and skill ratings.
      </p>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label style={{ color: '#8b949e' }}>Number of Pools:</label>
          <input
            type="number"
            min={2}
            max={16}
            value={numPools}
            onChange={(e) => onChangeNumPools(parseInt(e.target.value, 10) || 2)}
            style={{
              width: '60px',
              padding: '8px',
              background: '#0d1117',
              color: '#fff',
              border: '1px solid #30363d',
              borderRadius: '6px',
            }}
          />
        </div>
        <Button onClick={onGenerate} disabled={generating || generationLimitReached} variant="success">
          {generating ? 'Generating...' : 'Auto-Generate Pools'}
        </Button>
      </div>
    </Card>
  );
}
