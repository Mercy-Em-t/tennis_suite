'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Shield, MapPin, Activity, ChevronUp, ChevronDown } from 'lucide-react';
import { DrawViewer } from '@/components/tennis/DrawViewer';
import { MatchHubTimeline } from './MatchHubTimeline';
import { PlayerPerformanceSidebar } from './PlayerPerformanceSidebar';
import { MatchDetailModal } from './MatchDetailModal';

interface PlayerLiveTournamentViewProps {
  data: any;
  mutate: (key?: string) => void;
  tournamentRouteId: string;
}

export function PlayerLiveTournamentView({
  data,
  mutate,
  tournamentRouteId,
}: PlayerLiveTournamentViewProps) {
  const [isDrawOpen, setIsDrawOpen] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const { tournament, team, schedule } = data;

  const handleCheckIn = async () => {
    try {
      const res = await fetch(`/api/player/tournaments/${tournament.id}/checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isCheckedIn: !team.isCheckedIn }),
      });
      if (res.ok) {
        mutate(`/api/player/tournaments/${tournamentRouteId}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <>
      <header
        style={{
          marginBottom: '48px',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          paddingBottom: '32px',
        }}
      >
        <Badge variant={tournament.status === 'ACTIVE' ? 'success' : 'default'}>
          {tournament.status}
        </Badge>
        <h1 style={{ margin: '0 0 12px', fontSize: '3rem', fontWeight: 900, color: '#f0f6fc' }}>
          {tournament.name}
        </h1>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          }}
        >
          <div style={{ display: 'flex', gap: '24px', color: '#8b949e', fontSize: '1.1rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Shield size={20} /> Playing as:{' '}
              <strong style={{ color: '#fff' }}>{team.franchiseName}</strong>
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MapPin size={20} /> {tournament.location || 'Global Server'}
            </span>
          </div>
          <Button
            variant={team.isCheckedIn ? 'secondary' : 'primary'}
            onClick={handleCheckIn}
            style={{
              borderColor: team.isCheckedIn ? '#3fb950' : undefined,
              color: team.isCheckedIn ? '#3fb950' : undefined,
            }}
          >
            {team.isCheckedIn ? '✓ Checked In' : 'Check-In at Venue'}
          </Button>
        </div>
      </header>

      <Card
        style={{
          background: '#161b22',
          border: '1px solid rgba(255,255,255,0.1)',
          padding: '24px',
          marginBottom: '48px',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '24px',
        }}
      >
        <div>
          <h4
            style={{
              color: '#8b949e',
              fontSize: '0.85rem',
              textTransform: 'uppercase',
              marginBottom: '8px',
            }}
          >
            Format & Rules
          </h4>
          <div style={{ color: '#f0f6fc', fontSize: '0.95rem' }}>
            <p style={{ margin: '0 0 4px 0' }}>
              <strong>Format:</strong> {tournament.formatType}
            </p>
            <p style={{ margin: 0 }}>
              <strong>Rules:</strong> {tournament.scoringRules || 'Standard ITF'}
            </p>
          </div>
        </div>
        <div>
          <h4
            style={{
              color: '#8b949e',
              fontSize: '0.85rem',
              textTransform: 'uppercase',
              marginBottom: '8px',
            }}
          >
            Prize Pool
          </h4>
          <div style={{ color: '#3fb950', fontSize: '1.2rem', fontWeight: 700 }}>
            {tournament.prizeMoney || 'TBD / Glory'}
          </div>
        </div>
        <div>
          <h4
            style={{
              color: '#8b949e',
              fontSize: '0.85rem',
              textTransform: 'uppercase',
              marginBottom: '8px',
            }}
          >
            Venue Stations
          </h4>
          <div style={{ color: '#f0f6fc', fontSize: '0.95rem' }}>
            {tournament.stationInfo || 'Water: Court 1 & 4. First Aid: Main Desk.'}
          </div>
        </div>
        <div>
          <h4
            style={{
              color: '#8b949e',
              fontSize: '0.85rem',
              textTransform: 'uppercase',
              marginBottom: '8px',
            }}
          >
            Contact Directory
          </h4>
          <div style={{ color: '#f0f6fc', fontSize: '0.95rem' }}>
            <p style={{ margin: '0 0 4px 0' }}>
              E: {tournament.contactEmail || 'director@tournament.com'}
            </p>
            <p style={{ margin: 0 }}>P: {tournament.contactPhone || 'Contact Main Desk'}</p>
          </div>
        </div>
      </Card>

      <div style={{ marginBottom: '48px' }}>
        <div
          onClick={() => setIsDrawOpen(!isDrawOpen)}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            background: 'rgba(255,255,255,0.02)',
            padding: '16px 24px',
            borderRadius: '12px',
            border: '1px solid rgba(255,255,255,0.1)',
            marginBottom: isDrawOpen ? '24px' : '0',
          }}
        >
          <h2
            style={{
              fontSize: '1.5rem',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <Activity color="var(--primary)" /> Draws & Pools
          </h2>
          {isDrawOpen ? <ChevronUp /> : <ChevronDown />}
        </div>
        {isDrawOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
            <DrawViewer tournamentId={tournament.id} myTeamId={team.id} />
          </motion.div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
        <MatchHubTimeline
          schedule={schedule}
          teamId={team.id}
          onSelectMatch={setSelectedMatch}
        />
        <PlayerPerformanceSidebar schedule={schedule} teamId={team.id} />
      </div>

      {selectedMatch && (
        <MatchDetailModal match={selectedMatch} onClose={() => setSelectedMatch(null)} />
      )}
    </>
  );
}
