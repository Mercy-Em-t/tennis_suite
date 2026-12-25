'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';

export default function HostProfileSettings() {
  const [orgName, setOrgName] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) {
      setStatusMessage({ type: 'error', text: 'Please enter an organization name.' });
      return;
    }
    if (supportEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail.trim())) {
      setStatusMessage({ type: 'error', text: 'Please enter a valid support email address.' });
      return;
    }
    setStatusMessage({ type: 'success', text: 'Settings saved locally for this session.' });
  };

  return (
    <div style={{ padding: '40px 48px', color: '#f0f6fc', background: '#0d1117', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <header style={{ marginBottom: '32px' }}>
        <Link href="/app/dashboards/host" style={{ color: '#58a6ff', textDecoration: 'none', fontSize: '0.875rem', display: 'inline-block', marginBottom: '12px' }}>
          &larr; Back to Host Control Center
        </Link>
        <h1 style={{ fontSize: '2rem', fontWeight: 900, margin: '0 0 8px', letterSpacing: '-0.02em' }}>Host Profile & Settings</h1>
        <p style={{ color: '#8b949e', margin: 0 }}>Manage your organizational details, billing, and host preferences.</p>
      </header>

      <Card style={{ background: '#161b22', border: '1px solid rgba(255,255,255,0.07)', padding: '32px', maxWidth: '600px' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {statusMessage && (
            <div
              role="status"
              style={{
                padding: '12px 16px',
                borderRadius: '8px',
                fontSize: '0.875rem',
                fontWeight: 600,
                background: statusMessage.type === 'success' ? 'rgba(63,185,80,0.12)' : 'rgba(248,81,73,0.12)',
                border: statusMessage.type === 'success' ? '1px solid rgba(63,185,80,0.35)' : '1px solid rgba(248,81,73,0.35)',
                color: statusMessage.type === 'success' ? '#7ee787' : '#ff7b72',
              }}
            >
              {statusMessage.text}
            </div>
          )}
          <div>
            <label htmlFor="host-org-name" style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: '#8b949e', fontWeight: 600 }}>Organization Name</label>
            <input
              id="host-org-name"
              type="text"
              value={orgName}
              onChange={(e) => { setOrgName(e.target.value); setStatusMessage(null); }}
              placeholder="Tennis Academy"
              style={{ width: '100%', padding: '10px 12px', background: '#0d1117', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', borderRadius: '6px', boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label htmlFor="host-support-email" style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: '#8b949e', fontWeight: 600 }}>Support Email</label>
            <input
              id="host-support-email"
              type="email"
              value={supportEmail}
              onChange={(e) => { setSupportEmail(e.target.value); setStatusMessage(null); }}
              placeholder="support@tennis.com"
              style={{ width: '100%', padding: '10px 12px', background: '#0d1117', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', borderRadius: '6px', boxSizing: 'border-box' }}
            />
          </div>
          <div style={{ marginTop: '8px' }}>
            <button type="submit" style={{ background: '#1f6feb', color: '#fff', border: 'none', padding: '10px 24px', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}>
              Save Changes
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
