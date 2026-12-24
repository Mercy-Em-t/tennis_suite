'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { groupTeamsByCategory } from '@/lib/tournaments/rosterImport';
import { RosterBulkImport } from './RosterBulkImport';
import { RosterBucket } from './RosterBucket';
import { PHASE_LABELS, PHASE_VARIANTS, PRE_TOURNAMENT_STYLES as S } from './types';

interface RegistrationStageCardProps {
  tournament: any;
  updateTournament: (updates: any) => Promise<void>;
  mutate: () => void;
  viewMode: 'grid' | 'table';
  onToggleViewMode: () => void;
  onAdvance: () => void;
}

export function RegistrationStageCard({
  tournament,
  updateTournament,
  mutate,
  viewMode,
  onToggleViewMode,
  onAdvance,
}: RegistrationStageCardProps) {
  const [copied, setCopied] = useState(false);

  const cats = groupTeamsByCategory(tournament.teams || []);
  const phase = tournament.registrationPhase || 'EARLY';
  const hasOpenedRegistration = (tournament.teams || []).length > 0;
  const slugOrId = tournament.slug || tournament.id;

  const magicLink =
    typeof window !== 'undefined' ? `${window.location.origin}/tournaments/${slugOrId}/register` : '';
  const staffLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/tournaments/${slugOrId}/apply-staff`
      : '';

  const handleCopy = () => {
    navigator.clipboard.writeText(magicLink).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <Card style={S.card}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '24px',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#fff' }}>
            Stage 2: Registration Phase
          </h2>
          <Badge variant={PHASE_VARIANTS[phase] || 'default'}>
            {PHASE_LABELS[phase] || phase}
          </Badge>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '24px',
            marginBottom: '24px',
          }}
        >
          <div>
            <h4 style={{ color: '#fff', fontSize: '1rem', fontWeight: 600, marginBottom: '8px' }}>
              Player Magic Link
            </h4>
            <p style={{ color: '#8b949e', fontSize: '0.875rem', marginBottom: '12px' }}>
              Send this URL to players to register for this tournament.
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input readOnly value={magicLink} style={{ ...S.input, marginBottom: 0 }} />
              <Button variant="primary" onClick={handleCopy}>
                {copied ? 'Copied!' : 'Copy'}
              </Button>
            </div>
          </div>
          <div>
            <h4 style={{ color: '#fff', fontSize: '1rem', fontWeight: 600, marginBottom: '8px' }}>
              Call for Staff Link
            </h4>
            <p style={{ color: '#8b949e', fontSize: '0.875rem', marginBottom: '12px' }}>
              Public application link for Referees and Marshalls.
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                readOnly
                value={tournament.isActive ? staffLink : 'Tournament must be launched first'}
                style={{ ...S.input, marginBottom: 0, opacity: tournament.isActive ? 1 : 0.5 }}
              />
              <Button
                variant="primary"
                disabled={!tournament.isActive}
                onClick={() => {
                  navigator.clipboard.writeText(staffLink);
                  alert('Staff application link copied!');
                }}
              >
                Copy
              </Button>
            </div>
          </div>
        </div>

        <RosterBulkImport tournament={tournament} mutate={mutate} />

        {phase === 'EARLY' &&
          tournament.registrationEnd &&
          new Date() > new Date(tournament.registrationEnd) && (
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
                  Early Registration Deadline Passed
                </strong>
                <span style={{ color: '#8b949e', fontSize: '0.9rem' }}>
                  The designated early registration period has ended. Please advance the phase.
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <Button
                  variant="secondary"
                  onClick={() => {
                    if (
                      window.confirm(
                        'Are you sure you want to close Early Registration and switch to Late Registration? This cannot be undone.'
                      )
                    ) {
                      updateTournament({ registrationPhase: 'LATE' });
                    }
                  }}
                >
                  Switch to Late
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    if (
                      window.confirm('Are you sure you want to permanently close all registrations?')
                    ) {
                      updateTournament({ registrationPhase: 'CLOSED' });
                    }
                  }}
                >
                  Close Now
                </Button>
              </div>
            </div>
          )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(255,255,255,0.08)',
            paddingTop: '24px',
          }}
        >
          <div>
            <h3 style={{ fontSize: '1.2rem', color: '#fff', margin: 0 }}>
              {(tournament.teams || []).length} Teams Registered
            </h3>
            <span style={{ color: '#8b949e', fontSize: '0.85rem' }}>
              Across {Object.keys(cats).length} active divisions
            </span>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            {phase === 'CLOSED' && (
              <Button
                variant="success"
                disabled={hasOpenedRegistration}
                onClick={() => {
                  if (hasOpenedRegistration) return;
                  if (
                    window.confirm(
                      'Are you sure you want to open Early Registration? This can only be done once.'
                    )
                  ) {
                    updateTournament({ registrationPhase: 'EARLY' });
                  }
                }}
              >
                {hasOpenedRegistration ? 'Early Registration Was Opened' : 'Open Early Registration'}
              </Button>
            )}
            {phase === 'EARLY' && (
              <Button
                variant="secondary"
                onClick={() => {
                  if (
                    window.confirm(
                      'Are you sure you want to close Early Registration and switch to Late Registration? This cannot be undone.'
                    )
                  ) {
                    updateTournament({ registrationPhase: 'LATE' });
                  }
                }}
              >
                Switch to Late Onsite Reg
              </Button>
            )}
            {phase === 'LATE' && (
              <Button
                variant="danger"
                onClick={() => {
                  if (
                    window.confirm('Are you sure you want to permanently close all registrations?')
                  ) {
                    updateTournament({ registrationPhase: 'CLOSED' });
                  }
                }}
              >
                Close Registration
              </Button>
            )}

            {(phase === 'LATE' || phase === 'CLOSED') && (
              <Button variant="primary" onClick={onAdvance}>
                Proceed to Pool Manager →
              </Button>
            )}
          </div>
        </div>
      </Card>

      <RosterBucket
        tournament={tournament}
        categoriesMap={cats}
        viewMode={viewMode}
        onToggleViewMode={onToggleViewMode}
        mutate={mutate}
      />
    </div>
  );
}
