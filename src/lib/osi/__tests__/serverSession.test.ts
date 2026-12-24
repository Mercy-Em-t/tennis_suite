import { describe, it, expect, vi, beforeEach } from 'vitest';
import { signToken } from '@/lib/auth';
import { OsiErrorCode } from '../types';
import { serverSessionLayer } from '../ServerSessionModule';
import { serverApplicationLayer } from '../ServerApplicationModule';

describe('ServerSessionModule JWT & IDOR hardening', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const makeMessage = (sessionId: string, playerId = 'victim-player-id') => ({
    header: {
      session_id: sessionId,
      sender_id: playerId,
      recipient_id: 'SUPPORT_AGENT',
      timestamp: new Date().toISOString(),
    },
    payload: { playerId, tournamentId: 'tour-1', query: 'when is my match?' },
  });

  it('rejects missing, placeholder, and invalid tokens with ERR_SESSION_EXPIRED', async () => {
    for (const badToken of ['', 'auth_token_here', 'invalid_token', 'not.a.jwt']) {
      const res = await serverSessionLayer.receive(makeMessage(badToken));
      expect(res).toMatchObject({
        status: 'failure',
        error_code: OsiErrorCode.ERR_SESSION_EXPIRED,
      });
    }
  });

  it('verifies real JWTs and binds playerId to decoded.sub for PLAYER callers', async () => {
    const spy = vi
      .spyOn(serverApplicationLayer, 'processMessage')
      .mockResolvedValue({ payload: { success: true } } as any);

    const token = await signToken({
      sub: 'real-player-123',
      roles: ['PLAYER'],
      context: {
        activeRole: 'PLAYER',
        organizationId: null,
        activeTournamentId: null,
        assignedCourtId: null,
      },
    });

    const res = await serverSessionLayer.receive(makeMessage(token, 'other-player-999'));
    expect(res).toEqual({ payload: { success: true } });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0].payload.playerId).toBe('real-player-123');
  });

  it('preserves requested playerId for ADMIN/HOST callers', async () => {
    const spy = vi
      .spyOn(serverApplicationLayer, 'processMessage')
      .mockResolvedValue({ payload: { success: true } } as any);

    const token = await signToken({
      sub: 'admin-1',
      roles: ['ADMIN'],
      context: {
        activeRole: 'ADMIN',
        organizationId: null,
        activeTournamentId: null,
        assignedCourtId: null,
      },
    });

    await serverSessionLayer.receive(makeMessage(token, 'target-player-42'));
    expect(spy.mock.calls[0][0].payload.playerId).toBe('target-player-42');
  });
});
