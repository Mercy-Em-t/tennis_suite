'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Calendar, Bell, MapPin, Shield, PlayCircle, Share2 } from 'lucide-react';
import { groupScheduleMatches } from '@/lib/tournaments/playerStats';

interface MatchHubTimelineProps {
  schedule: any[];
  teamId: string;
  onSelectMatch: (match: any) => void;
}

export function MatchHubTimeline({ schedule, teamId, onSelectMatch }: MatchHubTimelineProps) {
  const groups = groupScheduleMatches(schedule);

  const downloadIcs = () => {
    const ics =
      'BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:Tennis Match\nEND:VEVENT\nEND:VCALENDAR';
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'match.ics';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      <section>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '24px',
          }}
        >
          <h2 style={{ fontSize: '1.8rem', margin: 0 }}>The Match Hub</h2>
        </div>

        {schedule.length === 0 ? (
          <Card
            style={{
              background: '#161b22',
              padding: '32px',
              textAlign: 'center',
              color: '#8b949e',
            }}
          >
            No matches scheduled yet.
          </Card>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '32px',
              position: 'relative',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: '16px',
                width: '2px',
                background: 'rgba(255,255,255,0.1)',
                zIndex: 0,
              }}
            />
            {groups.map(({ label, matches }, gIdx) => {
              if (matches.length === 0) return null;

              return (
                <div
                  key={label}
                  style={{ position: 'relative', zIndex: 1, paddingLeft: '48px' }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: '10px',
                      top: '0px',
                      width: '14px',
                      height: '14px',
                      borderRadius: '50%',
                      background: '#58a6ff',
                      border: '3px solid #0d1117',
                    }}
                  />
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '16px',
                    }}
                  >
                    <h3 style={{ margin: 0, color: '#8b949e', fontSize: '1.1rem' }}>{label}</h3>
                    {gIdx === 0 && (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={downloadIcs}
                          style={{ color: '#d2a8ff', fontSize: '0.8rem', padding: '4px 8px' }}
                        >
                          <Calendar size={14} style={{ marginRight: '4px' }} /> Sync Cal
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          style={{ color: '#58a6ff', fontSize: '0.8rem', padding: '4px 8px' }}
                        >
                          <Bell size={14} style={{ marginRight: '4px' }} /> Alerts
                        </Button>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {matches.map((m: any) => {
                      const myScore = m.isTeamA
                        ? m.scoreState?.setsA || 0
                        : m.scoreState?.setsB || 0;
                      const oppScore = m.isTeamA
                        ? m.scoreState?.setsB || 0
                        : m.scoreState?.setsA || 0;
                      const isReady = m.status === 'READY';

                      return (
                        <motion.div
                          key={m.id}
                          animate={
                            isReady
                              ? {
                                  boxShadow: [
                                    '0px 0px 0px rgba(88,166,255,0)',
                                    '0px 0px 20px rgba(88,166,255,0.8)',
                                    '0px 0px 0px rgba(88,166,255,0)',
                                  ],
                                }
                              : {}
                          }
                          transition={isReady ? { duration: 1.5, repeat: Infinity } : {}}
                          whileHover={{ scale: 1.02 }}
                          onClick={() => onSelectMatch(m)}
                          style={{ borderRadius: '12px', cursor: 'pointer' }}
                        >
                          <Card
                            style={{
                              background: '#161b22',
                              border: isReady
                                ? '1px solid #58a6ff'
                                : '1px solid rgba(255,255,255,0.1)',
                              padding: '24px',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <div>
                              <div
                                style={{
                                  display: 'flex',
                                  gap: '12px',
                                  alignItems: 'center',
                                  marginBottom: '12px',
                                }}
                              >
                                <Badge variant="default">{m.stage}</Badge>
                                <span
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    color: '#8b949e',
                                    fontSize: '0.9rem',
                                  }}
                                >
                                  <MapPin size={14} /> {m.court?.name || 'Court TBA'}
                                </span>
                              </div>
                              <h3
                                style={{
                                  margin: 0,
                                  fontSize: '1.5rem',
                                  fontWeight: 700,
                                  color: '#f0f6fc',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '12px',
                                }}
                              >
                                <Shield size={24} style={{ color: '#8b949e' }} />
                                vs {m.opponent}
                              </h3>
                            </div>

                            <div style={{ textAlign: 'right' }}>
                              <div style={{ marginBottom: '8px' }}>
                                <Badge variant={m.status === 'IN_PROGRESS' ? 'success' : 'default'}>
                                  {isReady ? 'REPORT TO COURT' : m.status.replace('_', ' ')}
                                </Badge>
                              </div>
                              {(m.status === 'COMPLETED' || m.status === 'IN_PROGRESS') && (
                                <div
                                  style={{
                                    fontSize: '2rem',
                                    fontWeight: 900,
                                    color:
                                      m.winnerId === teamId
                                        ? '#3fb950'
                                        : m.winnerId
                                          ? '#f85149'
                                          : '#f0f6fc',
                                  }}
                                >
                                  {myScore} - {oppScore}
                                </div>
                              )}
                            </div>
                          </Card>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 style={{ fontSize: '1.8rem', marginBottom: '24px' }}>Highlights Library</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          {[1, 2].map((i) => (
            <Card
              key={i}
              style={{
                background: '#161b22',
                border: '1px solid rgba(255,255,255,0.1)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '120px',
                  background: 'rgba(88, 166, 255, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <PlayCircle size={48} style={{ color: '#58a6ff', opacity: 0.5 }} />
              </div>
              <div
                style={{
                  padding: '16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: '0.9rem', color: '#8b949e' }}>
                  Generating Video Asset...
                </span>
                <Button variant="ghost" size="sm" style={{ color: '#d2a8ff' }}>
                  <Share2 size={16} />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
