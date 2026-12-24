'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';

interface PoolsWorkspaceHeaderProps {
  tournamentName: string;
  currentStatus: string;
  hasVisiblePools: boolean;
  onExportPdf: () => void;
  onApprove: () => void;
  onReject: () => void;
  onPublish: () => void;
  onRevert: () => void;
  onCommit: () => void;
  onDispatchEmails: () => void;
}

export function PoolsWorkspaceHeader({
  tournamentName,
  currentStatus,
  hasVisiblePools,
  onExportPdf,
  onApprove,
  onReject,
  onPublish,
  onRevert,
  onCommit,
  onDispatchEmails,
}: PoolsWorkspaceHeaderProps) {
  return (
    <header
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        paddingBottom: '24px',
        marginBottom: '32px',
      }}
    >
      <div>
        <Button
          variant="ghost"
          onClick={() => window.history.back()}
          style={{ marginBottom: '16px', padding: 0, color: '#58a6ff' }}
        >
          &larr; Back to {tournamentName} Dashboard
        </Button>
        <h1 style={{ fontSize: '2rem', fontWeight: 900, margin: 0 }}>
          {tournamentName} Pools Workspace
        </h1>
        <p style={{ color: '#8b949e', margin: 0 }}>
          Drag and drop franchises to override seeding. Create snapshots for versions.
        </p>
      </div>
      <div style={{ display: 'flex', gap: '12px' }}>
        <Button onClick={onExportPdf} variant="secondary">
          Export PDF
        </Button>

        {currentStatus === 'AWAITING_APPROVAL' && (
          <>
            <Button onClick={onApprove} variant="primary">
              Approve Draw
            </Button>
            <Button onClick={onReject} variant="danger">
              Reject Draw
            </Button>
          </>
        )}

        {currentStatus === 'ACTIVE' && hasVisiblePools && (
          <Button onClick={onPublish} variant="primary">
            Publish Draw
          </Button>
        )}

        {currentStatus === 'PUBLISHED' && (
          <>
            <Button onClick={onRevert} variant="secondary">
              Revert to Draft
            </Button>
            <Button onClick={onCommit} variant="success">
              Commit Draft
            </Button>
          </>
        )}

        <Button
          onClick={onDispatchEmails}
          variant="success"
          style={{
            marginLeft: '16px',
            background: '#238636',
            color: '#fff',
            border: '1px solid rgba(240,246,252,0.1)',
          }}
        >
          Email Official Draw
        </Button>
      </div>
    </header>
  );
}
