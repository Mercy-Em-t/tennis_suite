'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface LifecycleVisualizerProps {
  role: string;
  token?: string;
}

export function LifecycleVisualizer({ role, token }: LifecycleVisualizerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [simulatedRole, setSimulatedRole] = useState(role.toUpperCase());

  // Available roles for the simulator dropdown
  const availableRoles = ['MANAGER', 'HOST', 'PLAYER', 'REFEREE', 'MARSHALL', 'BROADCAST', 'PUBLIC'];

  useEffect(() => {
    // Once the iframe is loaded, we can send the context securely to the 3D engine
    if (loaded && iframeRef.current && iframeRef.current.contentWindow) {
      // Pass the persona/role down to the 3D canvas so it can lock/unlock nodes
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'SET_USER_CONTEXT',
          payload: {
            role: simulatedRole,
            token: token
          }
        },
        window.location.origin
      );
    }
  }, [loaded, simulatedRole, token]);

  return (
    <Card style={{ padding: '0', overflow: 'hidden', height: 'calc(100vh - 180px)', minHeight: '520px', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column' }}>
      <div
        data-testid="lifecycle-persona-toolbar"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          padding: '12px 16px',
          background: '#161b22',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: '0.8rem', color: '#8b949e', fontWeight: 600 }}>
          3D Digital Twin &middot; Persona Permission Simulator
        </span>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', background: '#0d1117', padding: '6px 14px', borderRadius: '999px', border: '1px solid rgba(88,166,255,0.35)' }}>
          <label htmlFor="simulate-persona-select" style={{ fontSize: '0.75rem', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
            Simulate Persona:
          </label>
          <select
            id="simulate-persona-select"
            value={simulatedRole}
            onChange={(e) => setSimulatedRole(e.target.value)}
            style={{ background: 'transparent', color: '#58a6ff', border: 'none', outline: 'none', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem' }}
          >
            {availableRoles.map(r => (
              <option key={r} value={r} style={{ background: '#050814', color: '#fff' }}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      <iframe
        ref={iframeRef}
        src="/3d-state-machine/index.html"
        onLoad={() => setLoaded(true)}
        style={{
          width: '100%',
          flex: 1,
          minHeight: 0,
          border: 'none',
          background: '#050814'
        }}
        title="3D Lifecycle State Machine"
        sandbox="allow-scripts allow-same-origin"
      />
    </Card>
  );
}
