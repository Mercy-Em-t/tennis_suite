import React from 'react';
import Link from 'next/link';

export default function NetworkDashboard() {
  return (
    <div style={{ padding: '48px', color: '#f0f6fc', background: '#0d1117', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: '0 0 8px 0' }}>Network Operations Center (NOC)</h1>
          <p style={{ color: '#8b949e', margin: 0 }}>Network infrastructure monitoring and API telemetry.</p>
        </div>
        <span style={{ padding: '6px 14px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700, background: 'rgba(63,185,80,0.12)', color: '#7ee787', border: '1px solid rgba(63,185,80,0.3)' }}>
          ● ALL SYSTEMS NOMINAL
        </span>
      </header>
      
      <div style={{ marginTop: '32px', background: '#161b22', border: '1px solid rgba(255,255,255,0.08)', padding: '32px', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <p style={{ margin: 0, color: '#c9d1d9' }}>No active incidents.</p>
        <Link href="/app/monitor" style={{ color: '#58a6ff', textDecoration: 'none', fontWeight: 700, fontSize: '0.9rem' }}>
          Open Live Telemetry Monitor →
        </Link>
      </div>
    </div>
  );
}
