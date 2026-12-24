'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';

interface PoolsFilterBarProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  availableVersions: string[];
  selectedVersion: string;
  onSelectVersion: (version: string) => void;
  showAwaitingApprovalBanner: boolean;
}

export function PoolsFilterBar({
  categories,
  selectedCategory,
  onSelectCategory,
  availableVersions,
  selectedVersion,
  onSelectVersion,
  showAwaitingApprovalBanner,
}: PoolsFilterBarProps) {
  return (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '32px',
        }}
      >
        <div style={{ display: 'flex', gap: '12px' }}>
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? 'primary' : 'secondary'}
              onClick={() => onSelectCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>

        {availableVersions.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ color: '#8b949e' }}>Snapshot Version:</span>
            <select
              value={selectedVersion}
              onChange={(e) => onSelectVersion(e.target.value)}
              style={{
                padding: '8px 16px',
                background: '#161b22',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '6px',
              }}
            >
              {availableVersions.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {showAwaitingApprovalBanner && (
        <div
          style={{
            background: 'rgba(210,153,34,0.1)',
            border: '1px solid rgba(210,153,34,0.4)',
            borderRadius: '8px',
            padding: '16px',
            marginBottom: '24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <strong style={{ color: '#d29922', display: 'block', marginBottom: '4px' }}>
              Draft Draw Submitted by Referee
            </strong>
            <span style={{ color: '#8b949e', fontSize: '0.9rem' }}>
              A referee has drafted these pools and submitted them for your approval. You can
              approve them to edit them, or reject them.
            </span>
          </div>
        </div>
      )}
    </>
  );
}
