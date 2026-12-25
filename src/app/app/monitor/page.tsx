'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

type HealthStatus = 'GREEN' | 'AMBER' | 'RED';

export default function SystemMonitorDashboard() {
  const [overview, setOverview] = useState<Record<string, HealthStatus>>({});
  const [auditLog, setAuditLog] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let interval: ReturnType<typeof setInterval> | null = null;

    const fetchTelemetry = async () => {
      try {
        const res = await fetch('/api/monitor/telemetry');
        if (res.status === 401 || res.status === 403) {
          if (!cancelled) {
            setErrorMessage('Monitor telemetry requires technical monitor or administrator permissions.');
          }
          if (interval) clearInterval(interval);
          return;
        }
        if (!res.ok) throw new Error('API Error');
        const data = await res.json();
        if (!cancelled) {
          setOverview(data.overview || {});
          setAuditLog(data.auditLog || []);
          setErrorMessage(null);
        }
      } catch {
        if (!cancelled) {
          setErrorMessage('Unable to reach monitor telemetry endpoint.');
        }
      }
    };

    void fetchTelemetry();
    interval = setInterval(() => { void fetchTelemetry(); }, 2000);

    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
    };
  }, []);

  const handleHotSwap = async (clientId: string) => {
    await fetch('/api/monitor/intervene', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'HOT_SWAP', clientId }),
    });
  };

  const handleReset = async (clientId: string) => {
    await fetch('/api/monitor/intervene', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'RESET_CONN', clientId }),
    });
  };

  const getStatusDotColor = (status: HealthStatus) => {
    switch (status) {
      case 'GREEN': return '#3fb950';
      case 'AMBER': return '#d29922';
      case 'RED': return '#f85149';
      default: return '#8b949e';
    }
  };

  const entries = Object.entries(overview);

  return (
    <div style={{ padding: '40px 32px', background: '#070b10', minHeight: '100vh', color: '#f0f6fc', fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <Link href="/app" style={{ color: '#58a6ff', fontSize: '0.875rem', textDecoration: 'none', display: 'inline-block', marginBottom: '8px' }}>
              ← Back to Dashboard
            </Link>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
              System Monitor Dashboard
            </h1>
          </div>
        </div>

        {errorMessage && (
          <div style={{ padding: '14px 18px', background: 'rgba(248, 81, 73, 0.1)', border: '1px solid rgba(248, 81, 73, 0.35)', borderRadius: '10px', color: '#f85149', marginBottom: '24px', fontSize: '0.95rem' }}>
            {errorMessage}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '36px' }}>
          {entries.map(([clientId, status]) => (
            <div
              key={clientId}
              style={{
                padding: '24px',
                borderRadius: '12px',
                border: status === 'RED' ? '2px solid #f85149' : '1px solid rgba(255,255,255,0.08)',
                background: '#161b22',
                boxShadow: status === 'RED' ? '0 0 18px rgba(248, 81, 73, 0.35)' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>{clientId}</h2>
                <div style={{ width: '14px', height: '14px', borderRadius: '50%', background: getStatusDotColor(status) }} />
              </div>
              <p style={{ fontSize: '0.875rem', color: '#8b949e', margin: '0 0 20px' }}>Status: {status}</p>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => handleReset(clientId)}
                  style={{ padding: '8px 14px', background: '#1f6feb', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  Force Reset
                </button>
                {status !== 'GREEN' && (
                  <button
                    onClick={() => handleHotSwap(clientId)}
                    style={{ padding: '8px 14px', background: '#da3633', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Hot-Swap Stream
                  </button>
                )}
              </div>
            </div>
          ))}
          {entries.length === 0 && !errorMessage && (
            <div style={{ padding: '24px', borderRadius: '12px', border: '1px dashed rgba(255,255,255,0.12)', background: '#0d1117', color: '#8b949e', fontStyle: 'italic' }}>
              No active clients connected.
            </div>
          )}
        </div>

        <div style={{ background: '#0d1117', padding: '24px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 16px', color: '#c9d1d9' }}>Technical Audit Trail</h3>
          <div style={{ maxHeight: '200px', overflowY: 'auto', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.85rem', color: '#7ee787', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {auditLog.length === 0 ? (
              <p style={{ color: '#8b949e', margin: 0 }}>No interventions logged.</p>
            ) : (
              auditLog.map((log, idx) => <div key={idx}>{log}</div>)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
