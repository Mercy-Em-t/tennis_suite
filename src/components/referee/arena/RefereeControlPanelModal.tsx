import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/Button';

interface RosterPlayer {
  id: string;
  name: string;
}

interface RefereeControlPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  teamAId: string;
  teamBId: string;
  teamAName: string;
  teamBName: string;
  teamAPlayers?: RosterPlayer[];
  teamBPlayers?: RosterPlayer[];
  isUpdating: boolean;
  onPause: (reason: string) => void;
  onRequestForfeit: (targetTeamId: string, forfeitReason: string) => void;
  onSubmitIncident: (payload: {
    incidentType: string;
    description: string;
    targetTeamId: string;
  }) => Promise<boolean>;
}

type PanelTab = 'PAUSE' | 'FORFEIT' | 'INCIDENT';

export function RefereeControlPanelModal({
  isOpen,
  onClose,
  teamAId,
  teamBId,
  teamAName,
  teamBName,
  teamAPlayers = [],
  teamBPlayers = [],
  isUpdating,
  onPause,
  onRequestForfeit,
  onSubmitIncident,
}: RefereeControlPanelModalProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>('PAUSE');
  const [interventionReason, setInterventionReason] = useState('MEDICAL_TIMEOUT');
  const [forfeitReason, setForfeitReason] = useState('WALKOVER');
  const [incidentType, setIncidentType] = useState('CODE_VIOLATION');
  const [incidentDescription, setIncidentDescription] = useState('');
  const [targetTeamId, setTargetTeamId] = useState('');

  const handleIncidentSubmit = async () => {
    const ok = await onSubmitIncident({
      incidentType,
      description: incidentDescription,
      targetTeamId,
    });
    if (ok) {
      setIncidentDescription('');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0,0,0,0.7)',
              zIndex: 100,
            }}
            onClick={onClose}
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            style={{
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              background: '#161b22',
              borderTop: '1px solid rgba(255,255,255,0.1)',
              borderTopLeftRadius: '16px',
              borderTopRightRadius: '16px',
              padding: '24px',
              zIndex: 101,
              display: 'flex',
              flexDirection: 'column',
              gap: '24px',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#fff' }}>
                Referee Command
              </h2>
              <button
                onClick={onClose}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#8b949e',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                }}
              >
                ×
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '16px',
                background: '#0d1117',
                padding: '16px',
                borderRadius: '8px',
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: '0.85rem',
                    color: '#8b949e',
                    textTransform: 'uppercase',
                    marginBottom: '8px',
                  }}
                >
                  Team A Roster
                </div>
                <strong style={{ color: '#fff' }}>{teamAName}</strong>
                {teamAPlayers.map((p) => (
                  <div key={p.id} style={{ fontSize: '0.9rem', color: '#c9d1d9' }}>
                    • {p.name}
                  </div>
                ))}
              </div>
              <div>
                <div
                  style={{
                    fontSize: '0.85rem',
                    color: '#8b949e',
                    textTransform: 'uppercase',
                    marginBottom: '8px',
                  }}
                >
                  Team B Roster
                </div>
                <strong style={{ color: '#fff' }}>{teamBName}</strong>
                {teamBPlayers.map((p) => (
                  <div key={p.id} style={{ fontSize: '0.9rem', color: '#c9d1d9' }}>
                    • {p.name}
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                gap: '12px',
                borderBottom: '1px solid rgba(255,255,255,0.1)',
                paddingBottom: '12px',
              }}
            >
              {(['PAUSE', 'FORFEIT', 'INCIDENT'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: activeTab === tab ? '#58a6ff' : '#8b949e',
                    fontWeight: activeTab === tab ? 700 : 400,
                    cursor: 'pointer',
                    fontSize: '1rem',
                    padding: '4px 8px',
                  }}
                >
                  {tab === 'PAUSE'
                    ? 'Intervention'
                    : tab === 'FORFEIT'
                      ? 'Forfeit'
                      : 'Log Incident'}
                </button>
              ))}
            </div>

            {activeTab === 'PAUSE' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <p style={{ color: '#8b949e', margin: 0 }}>
                  Pause the match clock and scoring for a medical timeout or weather
                  delay.
                </p>
                <select
                  value={interventionReason}
                  onChange={(e) => setInterventionReason(e.target.value)}
                  style={{
                    padding: '12px',
                    background: '#0d1117',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '6px',
                  }}
                >
                  <option value="MEDICAL_TIMEOUT">Medical Timeout</option>
                  <option value="WEATHER_DELAY">Weather Delay</option>
                  <option value="EQUIPMENT_ISSUE">Equipment Issue</option>
                  <option value="DISPUTE">Score Dispute</option>
                </select>
                <Button
                  variant="danger"
                  onClick={() => onPause(interventionReason)}
                  disabled={isUpdating}
                >
                  Pause Match
                </Button>
              </div>
            )}

            {activeTab === 'FORFEIT' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <p style={{ color: '#f85149', margin: 0, fontWeight: 600 }}>
                  WARNING: This ends the match immediately.
                </p>
                <select
                  value={forfeitReason}
                  onChange={(e) => setForfeitReason(e.target.value)}
                  style={{
                    padding: '12px',
                    background: '#0d1117',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '6px',
                  }}
                >
                  <option value="WALKOVER">No Show (Walkover)</option>
                  <option value="RETIREMENT">Retirement (Injury)</option>
                  <option value="DISQUALIFICATION">Disqualification</option>
                </select>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <Button
                    style={{ flex: 1, background: '#f85149', color: '#fff' }}
                    onClick={() => onRequestForfeit(teamAId, forfeitReason)}
                    disabled={isUpdating}
                  >
                    Forfeit {teamAName}
                  </Button>
                  <Button
                    style={{ flex: 1, background: '#f85149', color: '#fff' }}
                    onClick={() => onRequestForfeit(teamBId, forfeitReason)}
                    disabled={isUpdating}
                  >
                    Forfeit {teamBName}
                  </Button>
                </div>
              </div>
            )}

            {activeTab === 'INCIDENT' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <p style={{ color: '#8b949e', margin: 0 }}>
                  Log a code violation or official warning. Will be recorded in the
                  audit log.
                </p>
                <select
                  value={incidentType}
                  onChange={(e) => setIncidentType(e.target.value)}
                  style={{
                    padding: '12px',
                    background: '#0d1117',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '6px',
                  }}
                >
                  <option value="CODE_VIOLATION">Code Violation (Conduct)</option>
                  <option value="TIME_VIOLATION">Time Violation</option>
                  <option value="MEDICAL_INCIDENT">Medical Incident</option>
                </select>
                <select
                  value={targetTeamId}
                  onChange={(e) => setTargetTeamId(e.target.value)}
                  style={{
                    padding: '12px',
                    background: '#0d1117',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '6px',
                  }}
                >
                  <option value="">-- Select Target Team --</option>
                  <option value={teamAId}>{teamAName}</option>
                  <option value={teamBId}>{teamBName}</option>
                </select>
                <textarea
                  placeholder="Describe the incident..."
                  value={incidentDescription}
                  onChange={(e) => setIncidentDescription(e.target.value)}
                  style={{
                    padding: '12px',
                    background: '#0d1117',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '6px',
                    minHeight: '100px',
                  }}
                />
                <Button
                  variant="primary"
                  onClick={handleIncidentSubmit}
                  disabled={isUpdating || !incidentDescription}
                >
                  Submit Report
                </Button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
