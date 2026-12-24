'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';

export function PoolsKnockoutDraftSection({ onGenerateKnockouts }: { onGenerateKnockouts: () => void }) {
  return (
    <div
      style={{
        marginTop: '48px',
        borderTop: '1px solid rgba(255,255,255,0.1)',
        paddingTop: '32px',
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
        <div>
          <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#fff' }}>
            Knockout Draft Placeholder
          </h2>
          <p style={{ color: '#8b949e', margin: 0, marginTop: '8px' }}>
            Pre-generate placeholder matches (A1 vs B2, etc.) based on your pools. Ensure you have
            2 or 4 pools before drafting.
          </p>
        </div>
        <Button variant="primary" onClick={onGenerateKnockouts}>
          Generate Knockout Bracket
        </Button>
      </div>
    </div>
  );
}
