'use client';

import React from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Wallet, Target, Lightbulb } from 'lucide-react';
import { computePlayerWinRate } from '@/lib/tournaments/playerStats';

interface PlayerPerformanceSidebarProps {
  schedule: any[];
  teamId: string;
}

export function PlayerPerformanceSidebar({ schedule, teamId }: PlayerPerformanceSidebarProps) {
  const winRate = computePlayerWinRate(schedule, teamId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      <section>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '16px' }}>Player Performance</h2>
        <Card
          style={{
            background: '#161b22',
            border: '1px solid rgba(255,255,255,0.1)',
            padding: '24px',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              marginBottom: '24px',
            }}
          >
            <div
              style={{
                background: 'rgba(255,255,255,0.02)',
                padding: '16px',
                borderRadius: '8px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#f0f6fc' }}>
                {schedule.length}
              </div>
              <div style={{ fontSize: '0.85rem', color: '#8b949e', textTransform: 'uppercase' }}>
                Matches
              </div>
            </div>
            <div
              style={{
                background: 'rgba(255,255,255,0.02)',
                padding: '16px',
                borderRadius: '8px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#3fb950' }}>
                {winRate}%
              </div>
              <div style={{ fontSize: '0.85rem', color: '#8b949e', textTransform: 'uppercase' }}>
                Win Rate
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              marginBottom: '16px',
              borderTop: '1px solid rgba(255,255,255,0.1)',
              paddingTop: '16px',
            }}
          >
            <Wallet size={32} style={{ color: '#3fb950' }} />
            <div>
              <div style={{ fontSize: '0.9rem', color: '#8b949e', textTransform: 'uppercase' }}>
                Available Balance
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#f0f6fc' }}>$0.00</div>
            </div>
          </div>
          <Button variant="secondary" style={{ width: '100%' }}>
            Connect Stripe Express
          </Button>
        </Card>
      </section>

      <section>
        <h2
          style={{
            fontSize: '1.5rem',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Target color="#58a6ff" /> Shot Heatmap
        </h2>
        <Card
          style={{
            background: '#161b22',
            border: '1px solid rgba(255,255,255,0.1)',
            padding: '24px',
          }}
        >
          <div
            style={{
              width: '100%',
              height: '200px',
              background: '#3fb950',
              borderRadius: '4px',
              position: 'relative',
              overflow: 'hidden',
              border: '2px solid #fff',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: '20%',
                right: '20%',
                borderLeft: '2px solid rgba(255,255,255,0.5)',
                borderRight: '2px solid rgba(255,255,255,0.5)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: 0,
                right: 0,
                height: '2px',
                background: '#fff',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '25%',
                bottom: '25%',
                left: '50%',
                width: '2px',
                background: 'rgba(255,255,255,0.5)',
                transform: 'translateX(-50%)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '20%',
                left: '30%',
                width: '30px',
                height: '30px',
                background: 'radial-gradient(circle, rgba(255,0,0,0.8) 0%, rgba(255,0,0,0) 70%)',
                borderRadius: '50%',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '70%',
                left: '70%',
                width: '50px',
                height: '50px',
                background:
                  'radial-gradient(circle, rgba(255,165,0,0.8) 0%, rgba(255,165,0,0) 70%)',
                borderRadius: '50%',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '80%',
                left: '40%',
                width: '40px',
                height: '40px',
                background: 'radial-gradient(circle, rgba(255,0,0,0.9) 0%, rgba(255,0,0,0) 70%)',
                borderRadius: '50%',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '30%',
                left: '60%',
                width: '20px',
                height: '20px',
                background:
                  'radial-gradient(circle, rgba(255,255,0,0.8) 0%, rgba(255,255,0,0) 70%)',
                borderRadius: '50%',
              }}
            />
          </div>
          <p
            style={{
              margin: '12px 0 0',
              fontSize: '0.85rem',
              color: '#8b949e',
              textAlign: 'center',
            }}
          >
            Aggregated shot placement from your last 3 matches.
          </p>
        </Card>
      </section>

      <section>
        <h2
          style={{
            fontSize: '1.5rem',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Lightbulb color="#d2a8ff" /> Virtual Coach
        </h2>
        <Card
          style={{
            background: 'linear-gradient(145deg, #161b22, #0d1117)',
            border: '1px solid rgba(210,168,255,0.3)',
            padding: '24px',
          }}
        >
          <p style={{ margin: 0, fontSize: '1rem', color: '#f0f6fc', lineHeight: 1.6 }}>
            &ldquo;
            {winRate > 50
              ? 'Your aggressive baseline play is working. Maintain depth on your forehand to secure the upcoming match.'
              : 'Focus on improving your first serve percentage. Opponents are capitalizing on your second serve.'}
            &rdquo;
          </p>
          <div style={{ marginTop: '16px', display: 'flex', gap: '8px' }}>
            <Badge variant="default">AI Generated</Badge>
            <Badge variant="default">Based on Pool Stats</Badge>
          </div>
        </Card>
      </section>
    </div>
  );
}
