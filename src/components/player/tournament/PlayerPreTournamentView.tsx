'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Shield, Plus, Activity, ChevronUp, ChevronDown, Share2, Check, MessageCircle } from 'lucide-react';
import { DrawViewer } from '@/components/tennis/DrawViewer';
import {
  computeCountdown,
  getTeamCategoriesAndAvailable,
} from '@/lib/tournaments/playerStats';

interface PlayerPreTournamentViewProps {
  data: any;
  mutate: () => void;
}

export function PlayerPreTournamentView({ data, mutate }: PlayerPreTournamentViewProps) {
  const { tournament, team } = data;
  const [timeLeft, setTimeLeft] = useState(() => computeCountdown(tournament.startDate));
  const [copied, setCopied] = useState(false);
  const [isDrawOpen, setIsDrawOpen] = useState(false);
  const [addingCategory, setAddingCategory] = useState(false);

  const { teamCategories, availableCategories, canAddMore } = getTeamCategoriesAndAvailable(
    tournament,
    team
  );

  useEffect(() => {
    if (!tournament.startDate) return;
    const interval = setInterval(() => {
      const next = computeCountdown(tournament.startDate);
      setTimeLeft(next);
      if (next.d === 0 && next.h === 0 && next.m === 0 && next.s === 0) {
        clearInterval(interval);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [tournament.startDate]);

  const handleCopyLink = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    navigator.clipboard.writeText(`${origin}/checkout?t=${tournament.id}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddCategory = async (cat: string) => {
    setAddingCategory(true);
    try {
      const res = await fetch(`/api/player/tournaments/${tournament.id}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: cat }),
      });
      if (res.ok) {
        mutate();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to add category');
      }
    } catch (e) {
      console.error(e);
      alert('An error occurred.');
    }
    setAddingCategory(false);
  };

  return (
    <>
      <header style={{ marginBottom: '48px', textAlign: 'center' }}>
        <div style={{ marginBottom: '16px' }}>
          <Badge variant="accent">
            {tournament.registrationPhase === 'OPEN' || tournament.registrationPhase === 'EARLY'
              ? 'Registration Open'
              : 'Pre-Tournament'}
          </Badge>
        </div>
        <h1
          style={{
            margin: '0 0 12px',
            fontSize: '3.5rem',
            fontWeight: 900,
            color: '#f0f6fc',
            letterSpacing: '-0.02em',
          }}
        >
          {tournament.name}
        </h1>
        <p style={{ color: '#8b949e', fontSize: '1.2rem', maxWidth: '600px', margin: '0 auto' }}>
          You&apos;re successfully registered as <strong>{team.franchiseName}</strong>. The
          tournament starts soon!
        </p>
      </header>

      {tournament.startDate && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '24px',
            marginBottom: '48px',
          }}
        >
          {[
            { label: 'Days', value: timeLeft.d },
            { label: 'Hours', value: timeLeft.h },
            { label: 'Minutes', value: timeLeft.m },
            { label: 'Seconds', value: timeLeft.s },
          ].map((item) => (
            <div
              key={item.label}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            >
              <div
                style={{
                  background: 'linear-gradient(180deg, #161b22 0%, #0d1117 100%)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '16px',
                  width: '100px',
                  height: '100px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2.5rem',
                  fontWeight: 800,
                  color: '#58a6ff',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                }}
              >
                {item.value.toString().padStart(2, '0')}
              </div>
              <span
                style={{
                  color: '#8b949e',
                  marginTop: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                {item.label}
              </span>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          <Card
            style={{
              background: '#161b22',
              border: '1px solid rgba(255,255,255,0.1)',
              padding: '32px',
            }}
          >
            <h2
              style={{
                fontSize: '1.5rem',
                marginBottom: '24px',
                color: '#f0f6fc',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Shield color="var(--primary)" /> Registered Categories
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
              {teamCategories.length > 0 ? (
                teamCategories.map((cat) => (
                  <div
                    key={cat}
                    style={{
                      background: 'rgba(88,166,255,0.1)',
                      border: '1px solid rgba(88,166,255,0.3)',
                      color: '#58a6ff',
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontWeight: 600,
                    }}
                  >
                    {cat}
                  </div>
                ))
              ) : (
                <p style={{ color: '#8b949e', margin: 0 }}>No specific categories selected.</p>
              )}
            </div>

            {canAddMore && (
              <div
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid rgba(255,255,255,0.05)',
                  borderRadius: '12px',
                  padding: '24px',
                }}
              >
                <h3 style={{ fontSize: '1.1rem', margin: '0 0 16px 0', color: '#e6edf3' }}>
                  Add another category?
                </h3>
                <p style={{ color: '#8b949e', fontSize: '0.9rem', marginBottom: '16px' }}>
                  You can participate in up to 3 categories. Select an available category below to add
                  it to your registration.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                  {availableCategories.map((cat) => (
                    <Button
                      key={cat}
                      variant="secondary"
                      onClick={() => handleAddCategory(cat)}
                      disabled={addingCategory}
                      style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                      <Plus size={16} /> Add {cat}
                    </Button>
                  ))}
                </div>
              </div>
            )}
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
                padding: '24px',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.1)',
                marginBottom: isDrawOpen ? '24px' : '0',
                transition: 'all 0.2s ease',
              }}
            >
              <div>
                <h2
                  style={{
                    fontSize: '1.5rem',
                    margin: '0 0 8px 0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <Activity color="var(--primary)" /> Sneak Peek: Draws & Pools
                </h2>
                <p style={{ margin: 0, color: '#8b949e', fontSize: '0.9rem' }}>
                  If the organizer has published the draws early, you can view them here.
                </p>
              </div>
              {isDrawOpen ? <ChevronUp /> : <ChevronDown />}
            </div>
            {isDrawOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
              >
                <DrawViewer tournamentId={tournament.id} myTeamId={team.id} />
              </motion.div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <Card
            style={{
              background: 'linear-gradient(145deg, rgba(88,166,255,0.1), rgba(88,166,255,0.02))',
              border: '1px solid rgba(88,166,255,0.3)',
              padding: '24px',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                background: 'rgba(88,166,255,0.2)',
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px auto',
              }}
            >
              <Share2 size={24} color="#58a6ff" />
            </div>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '1.2rem', color: '#f0f6fc' }}>
              Invite Friends & Family
            </h3>
            <p
              style={{
                color: '#8b949e',
                fontSize: '0.9rem',
                marginBottom: '24px',
                lineHeight: 1.5,
              }}
            >
              Share this tournament with others to grow the competition! They can register using
              your unique link.
            </p>
            <Button
              variant="primary"
              style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: '8px' }}
              onClick={handleCopyLink}
            >
              {copied ? <Check size={18} /> : <Share2 size={18} />}
              {copied ? 'Copied to Clipboard!' : 'Copy Share Link'}
            </Button>
          </Card>

          <Card
            style={{
              background: '#161b22',
              border: '1px solid rgba(255,255,255,0.1)',
              padding: '24px',
            }}
          >
            <h3
              style={{
                margin: '0 0 16px 0',
                fontSize: '1.1rem',
                color: '#f0f6fc',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <MessageCircle color="#d2a8ff" size={20} /> Organizer Updates
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  padding: '16px',
                  borderRadius: '8px',
                  borderLeft: '3px solid #d2a8ff',
                }}
              >
                <p style={{ margin: '0 0 8px 0', color: '#e6edf3', fontSize: '0.95rem' }}>
                  &ldquo;Welcome to the tournament! Make sure to check in at the front desk at least
                  30 minutes before your first match.&rdquo;
                </p>
                <span style={{ fontSize: '0.8rem', color: '#8b949e' }}>- Tournament Director</span>
              </div>
              <div
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  padding: '16px',
                  borderRadius: '8px',
                  borderLeft: '3px solid rgba(255,255,255,0.2)',
                }}
              >
                <p style={{ margin: '0 0 8px 0', color: '#e6edf3', fontSize: '0.95rem' }}>
                  &ldquo;Draws will be published on Friday evening. Keep an eye on this page!&rdquo;
                </p>
                <span style={{ fontSize: '0.8rem', color: '#8b949e' }}>- System Notification</span>
              </div>
            </div>
            <Button variant="ghost" style={{ width: '100%', marginTop: '16px', color: '#8b949e' }}>
              View All Messages
            </Button>
          </Card>
        </div>
      </div>
    </>
  );
}
